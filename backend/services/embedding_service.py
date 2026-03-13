# handles converting text to vectors and storing in chromadb
# this was the hardest part of the project to understand

from typing import List
import chromadb
import google.generativeai as genai  # keeping this even though we migrated, just in case
from core.config import settings

# configure the embedding api
genai.configure(api_key=settings.GEMINI_API_KEY)


class EmbeddingService:
    """
    Stores embeddings in chromadb.
    Each college gets its own collection so data doesnt mix between colleges.
    """

    # only this model works with our api key - others gave errors
    EMBEDDING_MODELS = [
        "models/gemini-embedding-001",
    ]

    def __init__(self):
        # connect to chromadb, it stores data on disk
        self.client = chromadb.PersistentClient(path=settings.CHROMA_DB_PATH)
        self._working_model = None

    def get_embedding(self, content: str, task_type: str) -> list:
        """
        tries embedding models in order until one works.
        returns the embedding vector as a list.
        raises ValueError if all models fail (shouldnt happen normally)
        """
        last_error = None

        for model_name in self.EMBEDDING_MODELS:
            try:
                result = genai.embed_content(
                    model=model_name,
                    content=content,
                    task_type=task_type,
                )
                # success - remember which model worked
                if self._working_model != model_name:
                    print(f"[EMBEDDING] Using model: {model_name}")
                    self._working_model = model_name

                # not sure if this is the right way to get the embedding but it works
                return result["embedding"]
            except Exception as e:
                print(f"[EMBEDDING] Model {model_name} failed: {str(e)}")
                last_error = e
                continue

        raise ValueError(
            f"All embedding models failed. Last error: {str(last_error)}"
        )

    def get_or_create_collection(self, college_name: str):
        """
        get or create a chromadb collection for this college.
        each college gets separate storage so data doesnt mix
        """
        # sanitize the college name to make it a valid collection name
        safe_name = college_name.lower().replace(" ", "_").replace("-", "_")
        collection_name = f"chatwave_{safe_name}"[:63]

        return self.client.get_or_create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"}
        )

    def embed_and_store(
        self,
        chunks: List[str],
        source_name: str,
        source_type: str,
        college_name: str,
        department: str,
        scope: str,
        document_id: str,
    ):
        """
        takes text chunks, converts to embeddings, stores in chromadb
        """
        # each college gets separate storage so data doesnt mix
        collection = self.get_or_create_collection(college_name)

        # loop through each chunk and embed it
        for i, chunk in enumerate(chunks):
            # skip empty chunks, nothing to embed
            if not chunk.strip():
                continue

            # this is the actual chunk text we're embedding
            chunk_text = chunk

            # generate the embedding vector for this chunk
            embedding = self.get_embedding(chunk_text, "retrieval_document")

            # create unique id for this chunk
            chunk_id = f"{document_id}_chunk_{i}"

            # store in chromadb with metadata so we can filter later
            collection.add(
                ids=[chunk_id],
                embeddings=[embedding],
                documents=[chunk_text],
                metadatas=[
                    {
                        "source_name": source_name,
                        "source_type": source_type,
                        "college_name": college_name,
                        "department": department or "college_wide",
                        "scope": scope,
                        "document_id": document_id,
                        "chunk_index": i,
                    }
                ],
            )

    def delete_document_chunks(self, document_id: str, college_name: str):
        """
        delete all chunks for a document from chromadb.
        called when faculty or admin deletes a document
        """
        collection = self.get_or_create_collection(college_name)

        # find all chunks that belong to this document
        results = collection.get(where={"document_id": document_id})

        # delete them if any exist
        if results["ids"]:
            collection.delete(ids=results["ids"])
