from langchain_chroma import Chroma
from langchain_text_splitters import RecursiveCharacterTextSplitter
from core.config import settings
import os
import tempfile
import json
import math


_embeddings = None


def get_embeddings():
    """
    Layered embedding strategy:
    1. OpenAI (if key set)
    2. ChromaDB built-in ONNX embeddings (no PyTorch/TensorFlow needed)
    3. chromadb built-in ONNX embeddings (no PyTorch needed — always works)
    """
    global _embeddings
    if _embeddings is not None:
        return _embeddings

    # 1. OpenAI
    if settings.openai_api_key:
        try:
            from langchain_openai import OpenAIEmbeddings
            _embeddings = OpenAIEmbeddings(openai_api_key=settings.openai_api_key)
            return _embeddings
        except Exception as e:
            print(f"[Embeddings] OpenAI failed: {e}")

    # 2. ChromaDB built-in ONNX. Prefer this before HuggingFace because some
    # Windows Python installs eagerly import broken TensorFlow DLLs.
    try:
        from chromadb.utils.embedding_functions import ONNXMiniLM_L6_V2
        from langchain_core.embeddings import Embeddings

        class ChromaONNXEmbeddings(Embeddings):
            """Wraps ChromaDB's built-in ONNX embedder for LangChain."""
            def __init__(self):
                self._fn = ONNXMiniLM_L6_V2()

            def embed_documents(self, texts):
                return [self._to_list(vector) for vector in self._fn(texts)]

            def embed_query(self, text):
                return self._to_list(self._fn([text])[0])

            @staticmethod
            def _to_list(vector):
                return vector.tolist() if hasattr(vector, "tolist") else list(vector)

        print("[Embeddings] Using ChromaDB built-in ONNX MiniLM")
        _embeddings = ChromaONNXEmbeddings()
        return _embeddings
    except Exception as e:
        print(f"[Embeddings] ChromaDB ONNX failed: {e}")

    # 3. HuggingFace / sentence-transformers fallback.
    try:
        from langchain_community.embeddings import HuggingFaceEmbeddings
        emb = HuggingFaceEmbeddings(
            model_name="all-MiniLM-L6-v2",
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True},
        )
        # Quick smoke-test
        emb.embed_query("test")
        print("[Embeddings] Using HuggingFace all-MiniLM-L6-v2")
        _embeddings = emb
        return _embeddings
    except Exception as e:
        print(f"[Embeddings] HuggingFace unavailable: {e}")

    raise RuntimeError(
        "No embedding provider could be initialised.\n"
        "Fix: pip install 'sentence-transformers==2.7.0'"
    )


class LocalJsonVectorStore:
    """Small file-backed vector store for reliable local development."""

    def __init__(self, session_id: str):
        self.session_id = session_id
        self.embedding_function = get_embeddings()
        self.persist_dir = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "data", "local_vectors")
        )
        os.makedirs(self.persist_dir, exist_ok=True)
        safe_session = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in session_id)
        self.path = os.path.join(self.persist_dir, f"{safe_session}.json")

    def add_documents(self, documents) -> None:
        records = self._load()
        texts = [doc.page_content for doc in documents]
        embeddings = self.embedding_function.embed_documents(texts)

        for doc, embedding in zip(documents, embeddings):
            records.append({
                "content": doc.page_content,
                "metadata": dict(doc.metadata or {}),
                "embedding": embedding,
            })

        self._save(records)

    def similarity_search_with_score(self, query: str, k: int = 3):
        from langchain_core.documents import Document

        records = self._load()
        if not records:
            return []

        query_embedding = self.embedding_function.embed_query(query)
        scored = []
        for record in records:
            similarity = _cosine_similarity(query_embedding, record["embedding"])
            distance = 1 - similarity
            scored.append((
                Document(page_content=record["content"], metadata=record.get("metadata", {})),
                distance,
            ))

        return sorted(scored, key=lambda item: item[1])[:k]

    def _load(self) -> list:
        if not os.path.exists(self.path):
            return []
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                return json.load(f)
        except (json.JSONDecodeError, OSError):
            return []

    def _save(self, records: list) -> None:
        tmp_path = f"{self.path}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(records, f)
        os.replace(tmp_path, self.path)


def _cosine_similarity(left: list, right: list) -> float:
    dot = sum(a * b for a, b in zip(left, right))
    left_norm = math.sqrt(sum(a * a for a in left))
    right_norm = math.sqrt(sum(b * b for b in right))
    if not left_norm or not right_norm:
        return 0.0
    return dot / (left_norm * right_norm)


def get_local_vectorstore(session_id: str = "default") -> LocalJsonVectorStore:
    """Local file-backed vector store for development without Docker."""
    return LocalJsonVectorStore(session_id)


def get_vectorstore(session_id: str = "default") -> Chroma:
    """Remote ChromaDB (Docker). Falls back to local if unavailable."""
    import chromadb
    client = chromadb.HttpClient(
        host=settings.chroma_host, port=settings.chroma_port
    )
    return Chroma(
        client=client,
        collection_name=f"research_{session_id}",
        embedding_function=get_embeddings(),
    )


async def ingest_document(file_bytes: bytes, filename: str, session_id: str) -> int:
    """Parse, chunk, embed and store a document. Returns number of chunks stored."""
    ext = os.path.splitext(filename)[1].lower()

    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp.write(file_bytes)
        tmp_path = tmp.name

    try:
        # Load document
        if ext == ".pdf":
            try:
                from langchain_community.document_loaders import PyPDFLoader
                loader = PyPDFLoader(tmp_path)
            except ImportError:
                raise RuntimeError("pypdf is required for PDF uploads. Run: pip install pypdf")
        elif ext in (".txt", ".md"):
            from langchain_community.document_loaders import TextLoader
            loader = TextLoader(tmp_path, encoding="utf-8")
        else:
            raise ValueError(f"Unsupported file type: {ext}")

        docs = loader.load()
        if not docs:
            raise ValueError("Document appears to be empty or could not be parsed.")

        # Chunk
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            separators=["\n\n", "\n", ". ", " ", ""],
        )
        chunks = splitter.split_documents(docs)

        if not chunks:
            raise ValueError("No text could be extracted from the document.")

        # Tag metadata
        for chunk in chunks:
            chunk.metadata["session_id"] = session_id
            chunk.metadata["filename"] = filename
            chunk.metadata["source"] = filename

        # Store — try remote ChromaDB first, fall back to local
        try:
            vs = get_vectorstore(session_id)
        except Exception:
            vs = get_local_vectorstore(session_id)

        vs.add_documents(chunks)
        print(f"[Upload] '{filename}' -> {len(chunks)} chunks stored for session {session_id}")
        return len(chunks)

    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
