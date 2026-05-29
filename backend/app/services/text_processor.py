"""
Text Processing Utilities

Contains helper functions to clean and prepare text before it is sent to the AI model.
"""


def smart_truncate(text: str, max_words: int = 350) -> str:
    """
    Intelligently truncates a long document by taking the beginning and the end,
    skipping the middle.

    Why? Because for legal bills, the introduction (purpose) and conclusion
    (amendments/enactment) are the most important parts. The middle is often
    just procedural boilerplate.

    Args:
        text: The full text of the document.
        max_words: The approximate maximum number of words to keep. We default to 350
                   because mT5 tokenizes 350 words into roughly 500 subword tokens
                   (hitting the 512 token limit perfectly).

    Returns:
        The truncated text.
    """
    # Break the text into words
    words = text.split()

    # If the text is already short enough, just return it as is
    if len(words) <= max_words:
        return text

    # We want to take half from the beginning, and half from the end
    head_budget = max_words // 2
    tail_budget = max_words - head_budget

    # Get the first words and the last words
    head = words[:head_budget]
    tail = words[-tail_budget:]

    # Join them back together with a marker so the model knows we skipped some text
    truncated_text = (
        " ".join(head) + "\n\n... [MIDDLE SECTION OMITTED] ...\n\n" + " ".join(tail)
    )

    return truncated_text
