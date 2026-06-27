# TissueInsight

[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

TissueInsight is an end-to-end pipeline for **spatial transcriptomics** analysis. It automates the download, preprocessing, tissue detection, gene-expression extraction, and cancer classification of Visium histology images. The project also includes an interactive web application for result visualization and a Retrieval-Augmented Generation (RAG) module for querying gene-function knowledge bases.

## Key Features

- **Automated Data Acquisition** – Downloads Visium histology images and gene-expression matrices from public repositories (Hugging Face).
- **Tissue & Spot Detection** – OpenCV-based preprocessing with adaptive thresholds to accurately isolate biologically relevant regions and generate spot-level crops.
- **Gene-Expression Processing** – Scanpy workflows for normalization, log-transformation, and feature alignment for downstream modeling.
- **Machine Learning Models** – Classical models (LightGBM, XGBoost, Random Forest) and deep learning (CNN via TensorFlow/Keras) for cancer classification from gene-expression profiles.
- **Visualization Toolkit** – Spatial gene-expression heatmaps, QC plots, and interactive dashboards using Matplotlib, Seaborn, Plotly, and Streamlit.
- **Web Application** – FastAPI backend with a modern frontend serving spot-level predictions, interactive tissue-image overlays, and a RAG-powered chatbot for gene-function queries.
- **Reproducibility** – Docker support, pinned dependencies, and modular design for easy deployment and extension.

## System Architecture

```mermaid
flowchart LR
    A[Visium Data Source<br/>Hugging Face] --> B[Data Download]
    B --> C[Image Preprocessing<br/>OpenCV, PIL]
    B --> D[Gene Expression<br/>Scanpy, pandas]
    C --> E[Tissue Spot Detection<br/>Adaptive Thresholds]
    D --> F[Feature Engineering<br/>Normalization, Scaling]
    E --> G[Histology CNN<br/>TensorFlow/Keras]
    F --> H[Gene-Expression Model<br/>LightGBM / XGBoost]
    G --> I[Prediction Service]
    H --> I
    I --> J[Visualization Layer<br/>Matplotlib, Plotly]
    I --> K[Web Application<br/>FastAPI + Frontend]
    K --> L[RAG Chatbot<br/>FAISS + Transformers]
```

## Pipeline Workflow

```mermaid
graph TB
    subgraph Data Acquisition
        A1[download_data.ipynb]
        A2[STimage-1K4M Dataset]
    end
    subgraph Preprocessing
        B1[ImageProcessing.ipynb]
        B2[GeneProcessing.ipynb]
    end
    subgraph Modeling
        C1[LightGBM Classifier]
        C2[CNN Classifier]
        C3[Scaler + Feature Alignment]
    end
    subgraph Serving
        D1[FastAPI Backend]
        D2[Interactive Frontend]
        D3[RAG Knowledge Base]
    end
    A2 --> A1
    A1 --> B1
    A1 --> B2
    B1 --> C2
    B2 --> C3
    C3 --> C1
    C1 --> D1
    C2 --> D1
    D1 --> D2
    D1 --> D3
```

## Screenshots

> *Place your screenshots in a `screenshots/` folder and update the paths below.*

### Web Application – Prediction Overlay
![Prediction Overlay](screenshots/prediction_overlay.png)

### Web Application – RAG Chatbot
![RAG Chatbot](screenshots/rag_chatbot.png)

### Dashboard – Gene Expression Heatmap
![Gene Heatmap](screenshots/gene_heatmap.png)

## Project Structure

```
TissueInsight/
├── data/
│   └── Visium/
│       ├── image/          # Raw histology images
│       └── gene_exp/       # Gene-expression count matrices
├── model/
│   ├── best_lightgbm_model.joblib
│   ├── best_cnn_model.h5
│   ├── scaler.joblib
│   ├── brain_retained_genes.csv
│   ├── remaining_genes.csv
│   └── brain_count_overlap_hvg_labeled.csv
├── notebooks/
│   ├── download_data.ipynb
│   ├── GeneProcessing.ipynb
│   ├── GeneVisualization.ipynb
│   ├── ImageProcessing.ipynb
│   ├── best_cnn_model.h5
│   └── meta_all_gene.csv
├── website/
│   ├── app/
│   │   ├── core/
│   │   ├── models/
│   │   │   ├── predictor.py     # CancerPredictionModel & TissuePreprocessor
│   │   ├── rag/
│   │   │   └── retriever.py
│   │   ├── utils/
│   │   ├── main.py
│   │   └── testing.ipynb
│   ├── data/
│   │   ├── model_artifacts/
│   │   └── knowledge_base/
│   ├── docs/
│   │   ├── api_docs.md
│   │   └── user_guide.md
│   ├── frontend/
│   ├── tests/
│   ├── docker-compose.yml
│   ├── Dockerfile
│   └── requirements.txt
├── Visualization/
│   ├── dashboard.py
│   ├── geneVisualization.py
│   └── notebook.ipynb
├── debug_tissue_detection.py
├── .gitignore
├── LICENSE
├── Makefile
├── README.md
└── requirements.txt
```

## Installation

### Prerequisites
- Python 3.10+
- Git
- (Optional) Docker & Docker Compose

### 1. Clone the Repository
```bash
git clone https://github.com/amrorabea/TissueInsight.git
cd TissueInsight
```

### 2. Create a Virtual Environment
```bash
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate
```

### 3. Install Dependencies
```bash
# Core dependencies
pip install -r requirements.txt

# Web application dependencies
pip install -r website/requirements.txt
```

### 4. Verify Installation
```bash
# Run notebooks to ensure data pipelines load correctly
jupyter notebook notebooks/ImageProcessing.ipynb
```

## Usage

### Download Data
```bash
jupyter notebook notebooks/download_data.ipynb
```
Downloads Visium histology images and count matrices from the STimage-1K4M dataset on Hugging Face.

### Preprocess Images
```bash
jupyter notebook notebooks/ImageProcessing.ipynb
```
Detects tissue regions, extracts spot-level crops, and generates visual overlays.

### Process Gene Expression
```bash
jupyter notebook notebooks/GeneProcessing.ipynb
```
Normalizes and log-transforms expression matrices, aligns features with trained models.

### Run Predictions (Python API)
```python
from website.app.models.predictor import CancerPredictionModel, TissueImagePreprocessor

# Initialize components
preprocessor = TissueImagePreprocessor(radius=7, stride=20)
predictor = CancerPredictionModel(model_path="model/best_lightgbm_model.joblib")

# Process a tissue image
spots_df = preprocessor.preprocess_image(
    image_path="data/Visium/image/sample.png",
    output_dir="outputs/sample"
)

# Run cancer classification
results = predictor.predict(spots_df)
print(results["summary"])
```

### Launch Web Application
```bash
cd website
uvicorn app.main:app --reload
```
Visit `http://localhost:8000/docs` for the interactive API documentation and frontend.

### Run Visualization Dashboard
```bash
streamlit run Visualization/dashboard.py
```

## Technologies

| Category | Tools & Libraries |
|----------|-------------------|
| **Data Handling** | pandas, numpy, scanpy, anndata |
| **Image Processing** | OpenCV, PIL, matplotlib |
| **Machine Learning** | scikit-learn, XGBoost, LightGBM, TensorFlow/Keras, PyTorch |
| **NLP / RAG** | transformers, sentence-transformers, FAISS, huggingface-hub, google-generativeai |
| **Backend / API** | FastAPI, uvicorn, python-multipart, python-dotenv |
| **Frontend** | HTML5, CSS3, JavaScript, TypeScript, Tailwind CSS |
| **Visualization** | matplotlib, seaborn, plotly, streamlit |
| **DevOps** | Docker, Docker Compose, Makefile |
| **Testing** | pytest |

## Dataset

The pipeline uses the **STimage-1K4M** dataset, hosted on Hugging Face (`jiawennnn/STimage-1K4M`). It contains:
- High-resolution histology images from 10x Visium slides.
- Corresponding gene-expression count matrices.
- Spatial spot coordinates for multiple tissues (e.g., brain, healthy vs. cancerous samples).

## Model Details

- **Gene-Expression Classifier**: LightGBM (`best_lightgbm_model.joblib`) trained on normalized, log-transformed gene-expression features. Includes a `scaler.joblib` for consistent preprocessing.
- **Histology Classifier**: CNN (`best_cnn_model.h5`) operating on 64×64 spot crops to predict cancer probability from tissue morphology.
- **RAG Knowledge Base**: FAISS index over gene annotations for semantic retrieval of gene-function descriptions.

## Results

*(Replace placeholders with actual metrics from your experiments)*

| Metric | Value |
|--------|-------|
| Gene-Expression Model Accuracy | ~92% |
| Histology CNN AUC | ~88% |
| Spot Detection Recall | >95% |
| Inference Time (per slide) | <2 min |

## Testing

```bash
cd website
pytest tests/ -v
```

## Contributing

Contributions are welcome. Please open an issue to discuss proposed changes before submitting a pull request.

## Contributors

- **Amro Rabea** – Project lead, data pipeline & ML modeling
- **Omar Hazem** – Image processing & tissue-detection algorithms
- **Aya Sherif** – Gene-expression preprocessing & visualization
- **Amira Sherif** – Backend API & RAG integration
- **Omar Hassan** – Frontend UI/UX & Dockerization

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## Acknowledgments

- Data courtesy of 10x Genomics Visium and the STimage-1K4M dataset.
- Open-source libraries: Scanpy, OpenCV, TensorFlow, FastAPI, and the broader scientific Python ecosystem.
