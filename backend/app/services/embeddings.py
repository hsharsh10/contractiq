import math
import re
from collections import Counter
from typing import Sequence

from app.config import Settings


def _cosine_similarity(a: Sequence[float], b: Sequence[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def _lexical_similarity(query: str, text: str) -> float:
    q_tokens = Counter(re.findall(r"\b[a-z0-9]{2,}\b", query.lower()))
    t_tokens = Counter(re.findall(r"\b[a-z0-9]{2,}\b", text.lower()))
    if not q_tokens or not t_tokens:
        return 0.0
    common = set(q_tokens.keys()) & set(t_tokens.keys())
    dot = sum(q_tokens[k] * t_tokens[k] for k in common)
    norm_q = math.sqrt(sum(v * v for v in q_tokens.values()))
    norm_t = math.sqrt(sum(v * v for v in t_tokens.values()))
    if norm_q == 0.0 or norm_t == 0.0:
        return 0.0
    return dot / (norm_q * norm_t)


def rank_texts_semantically(
    query: str,
    texts: list[str],
    settings: Settings,
) -> list[tuple[int, float]]:
    """Rank candidate texts by semantic similarity to query.

    Uses Gemini Embeddings (`gemini-embedding-001`) when configured, with deterministic
    lexical cosine fallback if embeddings are unavailable.
    Returns list of (index, score) sorted descending.
    """
    if not texts:
        return []

    if settings.ai_provider == "gemini" and settings.gemini_api_key.strip():
        try:
            from google import genai

            client = genai.Client(api_key=settings.gemini_api_key)
            all_inputs = [query] + texts[:50]
            response = client.models.embed_content(
                model=settings.gemini_embedding_model,
                contents=all_inputs,
            )
            embeddings = getattr(response, "embeddings", None) or []
            if len(embeddings) == len(all_inputs):
                q_vec = embeddings[0].values
                scored = [
                    (i, _cosine_similarity(q_vec, embeddings[i + 1].values))
                    for i in range(len(all_inputs) - 1)
                ]
                scored.sort(key=lambda item: item[1], reverse=True)
                return scored
        except Exception:
            pass

    scored_lex = [(i, _lexical_similarity(query, t)) for i, t in enumerate(texts)]
    scored_lex.sort(key=lambda item: item[1], reverse=True)
    return scored_lex
