"""
gradio_app/app.py
=================

A clean, simple Gradio web interface for the Bill Summarizer.

Why Gradio?
-----------
Gradio is the standard way ML engineers share models. It's incredibly fast to
build and is natively supported by HuggingFace Spaces. This app doesn't load
the heavy mT5 model itself — instead, it makes HTTP requests to our FastAPI
backend. This separates the "frontend" from the "compute engine".

How to deploy to HuggingFace Spaces:
1. Create a new Space on huggingface.co (select "Gradio" as the SDK)
2. Upload this app.py and requirements.txt to the Space
3. Go to Space Settings -> Variables and Secrets
4. Add a secret: NEXT_PUBLIC_API_URL = "https://your-azure-backend-url.com"
"""

import os
import requests
import gradio as gr
from dotenv import load_dotenv

# Load environment variables (e.g., NEXT_PUBLIC_API_URL)
load_dotenv()

def summarize_bill(text: str, max_length: int) -> tuple[str, str, str, str]:
    """
    Sends the bill text to our FastAPI backend and formats the response.
    Returns: (Summary, Latency, ROUGE-L note, BERTScore note)
    """
    if not text or len(text.strip()) < 50:
        return (
            "Error: Please paste at least 50 characters of a Congressional bill.",
            "—",
            "—",
            "—"
        )

    # Get the backend URL. Fall back to localhost if running locally without .env
    api_url = os.getenv("NEXT_PUBLIC_API_URL", "http://localhost:8000")
    endpoint = f"{api_url}/api/v1/summarize"

    try:
        response = requests.post(
            endpoint,
            json={
                "text": text,
                "max_length": int(max_length)
            },
            timeout=60  # Generous timeout since generation can take a few seconds
        )
        
        if response.status_code == 503:
            return (
                "Error 503: The model is still loading on the server. Please try again in a few seconds.",
                "—", "—", "—"
            )
        elif response.status_code == 422:
            return (
                "Error 422: Invalid input. Ensure your text is a valid bill excerpt.",
                "—", "—", "—"
            )
        elif response.status_code != 200:
            return (
                f"Error {response.status_code}: {response.text}",
                "—", "—", "—"
            )

        data = response.json()
        summary = data.get("summary", "No summary returned.")
        latency_ms = data.get("latency_ms", 0)
        model_version = data.get("model_version", "unknown")
        
        latency_display = f"{latency_ms} ms (using {model_version})"
        
        # Note: ROUGE and BERTScore are evaluated offline against a reference summary,
        # so they aren't computed per-request in production.
        return (
            summary,
            latency_display,
            "See README (Evaluated Offline)",
            "See README (Evaluated Offline)"
        )

    except requests.exceptions.ConnectionError:
        return (
            f"Connection Error: Could not reach the backend at {api_url}. Is the FastAPI server running?",
            "—", "—", "—"
        )
    except Exception as e:
        return (
            f"An unexpected error occurred: {str(e)}",
            "—", "—", "—"
        )


# =============================================================================
# Gradio Interface Definition
# =============================================================================

# Example bills for users to test with 1 click
EXAMPLES = [
    [
        "A bill to amend title 18, United States Code, to establish penalties for unauthorized access to protected "
        "computer systems and to provide for civil remedies in cases involving unauthorized access to such systems, "
        "and for other purposes. Be it enacted by the Senate and House of Representatives of the United States of "
        "America in Congress assembled, that this Act may be cited as the Computer Security Enhancement Act. Section 2 "
        "of this Act provides that any person who knowingly accesses a protected computer without authorization, or "
        "exceeds authorized access, and thereby obtains information from any protected computer, shall be fined under "
        "this title or imprisoned not more than 10 years, or both.",
        128
    ],
    [
        "To amend the Internal Revenue Code of 1986 to provide a tax credit for the purchase of electric bicycles. "
        "Be it enacted by the Senate and House of Representatives of the United States of America in Congress assembled. "
        "Section 1. Short Title. This Act may be cited as the 'Electric Bicycle Incentive Kickstart for the Environment "
        "(E-BIKE) Act'. Section 2. The Internal Revenue Code of 1986 is amended by inserting after section 36B the "
        "following new section: 'Sec. 36C. Electric Bicycles. In the case of an individual, there shall be allowed as a "
        "credit against the tax imposed by this subtitle for the taxable year an amount equal to 30 percent of the cost "
        "of a qualified electric bicycle placed in service by the taxpayer during such taxable year.'",
        128
    ],
    [
        "A bill to direct the Secretary of Health and Human Services to conduct a study on the public health impacts "
        "of microplastics in drinking water, and for other purposes. The Secretary of Health and Human Services, acting "
        "through the Director of the Centers for Disease Control and Prevention and in consultation with the "
        "Administrator of the Environmental Protection Agency, shall conduct a comprehensive study to evaluate the "
        "prevalence of microplastics in public water systems. Not later than 1 year after the date of enactment of this "
        "Act, the Secretary shall submit to Congress a report detailing the findings of such study, including any "
        "observed correlations between microplastic consumption and adverse health outcomes.",
        128
    ]
]

with gr.Blocks(theme=gr.themes.Default(primary_hue="blue")) as demo:
    gr.Markdown("# 📄 Congressional Bill Summarizer")
    gr.Markdown(
        "Fine-tuned mT5 model trained on 22K US Congressional bills. "
        "Paste any bill text to get an instant 2-3 sentence summary."
    )

    with gr.Row():
        with gr.Column(scale=2):
            input_text = gr.Textbox(
                lines=12,
                label="Paste your Congressional bill text here",
                placeholder="A bill to amend...",
            )
            max_len_slider = gr.Slider(
                minimum=50,
                maximum=512,
                value=128,
                step=1,
                label="Max Summary Length (tokens)"
            )
            
            with gr.Row():
                btn_clear = gr.ClearButton([input_text, max_len_slider], value="Reset")
                btn_summarize = gr.Button("Summarize", variant="primary")

        with gr.Column(scale=2):
            output_summary = gr.Textbox(
                lines=6,
                label="Generated Summary"
            )
            
            with gr.Row():
                out_latency = gr.Textbox(label="Latency (ms)")
                out_rouge = gr.Textbox(label="ROUGE-L Score")
                out_bert = gr.Textbox(label="BERTScore")

    gr.Examples(
        examples=EXAMPLES,
        inputs=[input_text, max_len_slider],
        label="Try an example bill:"
    )

    # Wire up the button to the function
    btn_summarize.click(
        fn=summarize_bill,
        inputs=[input_text, max_len_slider],
        outputs=[output_summary, out_latency, out_rouge, out_bert]
    )

if __name__ == "__main__":
    # Launch the Gradio server
    demo.launch(server_name="0.0.0.0", server_port=7860, share=False)
