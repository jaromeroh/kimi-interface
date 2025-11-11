from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import sys
import io
import base64
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, PageBreak, Table, TableStyle
from reportlab.lib import colors
from io import BytesIO
import json

app = FastAPI(title="Kimi K2 Python Service")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExecutePythonRequest(BaseModel):
    code: str
    data: Optional[Dict[str, Any]] = None


class CreatePDFRequest(BaseModel):
    title: str
    content: str
    images: Optional[List[str]] = None


@app.get("/")
async def root():
    return {
        "message": "Kimi K2 Python Service",
        "status": "running",
        "endpoints": ["/execute-python", "/create-pdf"],
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.post("/execute-python")
async def execute_python(request: ExecutePythonRequest):
    """Execute Python code and return results, including any generated images"""
    try:
        # Prepare execution environment
        local_vars = {"data": request.data or {}}
        output_buffer = io.StringIO()
        sys.stdout = output_buffer

        # Store any matplotlib figures
        images = []

        # Execute the code
        exec(request.code, {"__builtins__": __builtins__}, local_vars)

        # Reset stdout
        sys.stdout = sys.__stdout__

        # Capture any matplotlib figures
        if plt.get_fignums():
            for fig_num in plt.get_fignums():
                fig = plt.figure(fig_num)
                buf = BytesIO()
                fig.savefig(buf, format="png", dpi=150, bbox_inches="tight")
                buf.seek(0)
                img_base64 = base64.b64encode(buf.read()).decode("utf-8")
                images.append(img_base64)
                plt.close(fig)

        # Get output
        output = output_buffer.getvalue()

        # Get any returned result
        result = local_vars.get("result", None)

        return {
            "success": True,
            "output": output,
            "result": result,
            "images": images,
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "output": "",
            "images": [],
        }
    finally:
        sys.stdout = sys.__stdout__
        plt.close("all")


@app.post("/create-pdf")
async def create_pdf(request: CreatePDFRequest):
    """Generate a professional PDF report"""
    try:
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        story = []
        styles = getSampleStyleSheet()

        # Title style
        title_style = ParagraphStyle(
            "CustomTitle",
            parent=styles["Heading1"],
            fontSize=24,
            textColor=colors.HexColor("#1a1a1a"),
            spaceAfter=30,
            alignment=1,  # Center
        )

        # Add title
        story.append(Paragraph(request.title, title_style))
        story.append(Spacer(1, 0.3 * inch))

        # Parse and add content
        lines = request.content.split("\n")
        for line in lines:
            line = line.strip()
            if not line:
                story.append(Spacer(1, 0.1 * inch))
                continue

            if line.startswith("# "):
                # H1
                story.append(Paragraph(line[2:], styles["Heading1"]))
            elif line.startswith("## "):
                # H2
                story.append(Paragraph(line[3:], styles["Heading2"]))
            elif line.startswith("### "):
                # H3
                story.append(Paragraph(line[4:], styles["Heading3"]))
            elif line.startswith("- ") or line.startswith("* "):
                # Bullet point
                story.append(Paragraph(f"• {line[2:]}", styles["Normal"]))
            else:
                # Normal text
                story.append(Paragraph(line, styles["Normal"]))

        # Add images if provided
        if request.images:
            story.append(Spacer(1, 0.3 * inch))
            story.append(Paragraph("Visualizations", styles["Heading2"]))
            story.append(Spacer(1, 0.2 * inch))

            for img_data in request.images:
                try:
                    if img_data.startswith("data:image"):
                        img_data = img_data.split(",")[1]

                    img_bytes = base64.b64decode(img_data)
                    img_buffer = BytesIO(img_bytes)
                    img = Image(img_buffer, width=5 * inch, height=3 * inch)
                    story.append(img)
                    story.append(Spacer(1, 0.2 * inch))
                except Exception as e:
                    print(f"Error adding image: {e}")

        # Build PDF
        doc.build(story)
        buffer.seek(0)

        return Response(
            content=buffer.getvalue(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{request.title}.pdf"'},
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
