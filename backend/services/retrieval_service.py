# this searches chromadb to find relevant document chunks
# basically converts the question to a vector and finds similar vectors

from typing import List, Dict
from services.embedding_service import EmbeddingService
from core.config import settings

# create one instance of embedding service to reuse
embedding_service = EmbeddingService()


class RetrievalService:
    """
    searches chromadb for chunks similar to the user query
    """

    def search(
        self,
        query: str,
        college_name: str,
        top_k: int = 5,
    ) -> List[Dict]:
        """
        takes a query string and returns the most similar chunks from chromadb
        """
        # get the collection for this college
        collection = embedding_service.get_or_create_collection(college_name)

        # dont bother searching if nothing is stored yet
        if collection.count() == 0:
            return []

        # convert the query text to an embedding vector
        query_embedding = embedding_service.get_embedding(
            query, "retrieval_query"
        )

        # search chromadb for similar vectors
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k, collection.count()),
            include=["documents", "metadatas", "distances"],
        )

        # no results found
        if not results["documents"][0]:
            return []

        # build the list of chunks to return
        chunks = []
        for i, doc in enumerate(results["documents"][0]):
            chunks.append(
                {
                    "content": doc,
                    "metadata": results["metadatas"][0][i],
                    "distance": results["distances"][0][i],
                }
            )

        return chunks
