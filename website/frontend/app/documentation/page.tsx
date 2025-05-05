"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useState, useEffect } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { okaidia } from 'react-syntax-highlighter/dist/esm/styles/prism';

export default function Documentation() {
  // State to track which code sections are expanded
  const [expandedSections, setExpandedSections] = useState({
    slideSelection: false,
    hvgIdentification: false,
    geneOverlap: false,
    tissueOverlap: false,
    overlapHvg: false
  });

  // Toggle function for expanding/collapsing code sections
  const toggleSection = (section) => {
    setExpandedSections({
      ...expandedSections,
      [section]: !expandedSections[section]
    });
  };

  return (
    <div className="container py-10 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Documentation</h1>

      <div className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Introduction to TissueInsight</CardTitle>
            <CardDescription>Overview of our platform and capabilities</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              TissueInsight is a state-of-the-art platform designed to analyze spatial transcriptomics data and provide
              insights through advanced AI algorithms. Our system can process spatial gene expression data, identify
              patterns, and offer tissue-specific interpretations to accelerate biomedical research.
            </p>
            <p>
              Built on the STimage-1K4M dataset, our platform leverages deep learning techniques to analyze and visualize
              spatial gene expression patterns across multiple tissue types.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dataset</CardTitle>
            <CardDescription>Information about the underlying data powering our platform</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              TissueInsight is powered by the <a href="https://huggingface.co/datasets/jiawennnn/STimage-1K4M" className="text-blue-500 hover:underline">STimage-1K4M dataset</a>, 
              which contains spatial transcriptomics data across diverse tissue types. This comprehensive dataset enables 
              our models to understand the spatial organization of gene expression in different biological contexts.
            </p>
            <p>
              The dataset includes:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Spatial gene expression data from various tissue types</li>
              <li>Histological images aligned with gene expression data</li>
              <li>Metadata for biological sample context</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Preprocessing Pipeline</CardTitle>
            <CardDescription>How we prepare gene expression data for analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              Our platform implements a robust preprocessing pipeline to ensure high-quality data analysis:
            </p>
            <ol className="list-decimal pl-6 space-y-4">
              <li>
                <div className="flex justify-between items-center">
                  <div>
                    <strong>Slide Selection and Organization</strong>
                    <p className="mt-1">We organize tissue samples by slide IDs to maintain data integrity during processing.</p>
                  </div>
                  <button 
                    onClick={() => toggleSection('slideSelection')}
                    className="flex items-center text-blue-500 hover:text-blue-700"
                  >
                    View Code {expandedSections.slideSelection ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                {expandedSections.slideSelection && (
                  <div className="mt-2 bg-gray-100 p-4 rounded-md overflow-auto">
                    <SyntaxHighlighter language="python" style={okaidia} showLineNumbers={true}>
                      {`def save_slides(filtered_meta, tissue):
    try:
        # Define file path
        slide_dir = os.path.join(f"{path}/preprocessed_genes/slides")
        os.makedirs(slide_dir, exist_ok=True)

        filtered_meta['slide'].to_csv(f"{slide_dir}/{tissue}_slide.csv", index=False, header=False)
        print(f"Success Slide file created for tissue: {tissue}")
    except Exception as e:
        print(f"Error Creating slide for {tissue}: {e}")`}
                    </SyntaxHighlighter>
                  </div>
                )}
              </li>
              <li>
                <div className="flex justify-between items-center">
                  <div>
                    <strong>Highly Variable Gene (HVG) Identification</strong>
                    <p className="mt-1">For each tissue slide, we identify the most informative genes using scanpy's highly variable gene detection algorithm, focusing on the top 128 genes that capture the most biological variation.</p>
                  </div>
                  <button 
                    onClick={() => toggleSection('hvgIdentification')}
                    className="flex items-center text-blue-500 hover:text-blue-700"
                  >
                    View Code {expandedSections.hvgIdentification ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                {expandedSections.hvgIdentification && (
                  <div className="mt-2 bg-gray-100 p-4 rounded-md overflow-auto">
                    <SyntaxHighlighter language="python" style={okaidia} showLineNumbers={true}>
                      {`def find_hvg(slide, path):
    try:
        gene_exp_slide = pd.read_csv(f'{path}/Visium/gene_exp/{slide}_count.csv', sep=',', index_col=0)
        adata = sc.AnnData(gene_exp_slide)
        adata.var_names_make_unique()

        sc.pp.filter_cells(adata, min_genes=1)
        sc.experimental.pp.highly_variable_genes(adata, n_top_genes=128)

        # Get HVG column names
        hvg_genes = adata.var[adata.var['highly_variable']].index.tolist()

        # Save HVG expression matrix (optional)
        adata_hvg = adata[:, hvg_genes].copy()
        sc.pp.normalize_total(adata_hvg)
        sc.pp.log1p(adata_hvg)

        hvg_df = pd.DataFrame(adata_hvg.X, index=adata_hvg.obs.index, columns=adata_hvg.var_names)
        hvg_df.to_csv(f'../data/preprocessed_genes/HVG/{slide}_count_hvg.csv', sep=',')

        print(f"FOUND HVG: {path}/Visium/gene_exp/{slide}_count.csv")
        return hvg_genes

    except Exception as e:
        print(f"Error processing slide {slide}: {e}")
        return []

def find_hvgs(tissue):
    try:
        os.makedirs(f"{path}/preprocessed_genes/HVG", exist_ok=True)

        slide_file = f'{path}/preprocessed_genes/slides/{tissue}_slide.csv'
        with open(slide_file, 'r') as f:
            slides = f.read().splitlines()
        
        all_hvg_records = {}

        for slide in slides:
            hvg_genes = find_hvg(slide, path)
            all_hvg_records[slide] = hvg_genes

        # Save all HVGs to a CSV file
        hvg_df = pd.DataFrame(all_hvg_records)
        hvg_df.to_csv(f"{path}/preprocessed_genes/HVG/{tissue}_hvg_list.csv", index=False)

        print(f"✅ HVG gene list saved for tissue: {tissue}")

        return all_hvg_records

    except Exception as e:
        print(f"❌ Error creating HVG files for {tissue}: {e}")

        return None

def combine_hvg(tissue):
    try:
        path = '../data'
        combined_hvg_dir='../data/preprocessed_genes/combined_hvg/'
        output_file = f'{combined_hvg_dir}{tissue}_count_hvg.csv'
        slide_file = f'../data/preprocessed_genes/slides/{tissue}_slide.csv'

        os.makedirs(combined_hvg_dir, exist_ok=True)

        # Remove the output file if it exists
        if os.path.exists(output_file):
            os.remove(output_file)
        
        # Read slide names from file
        with open(slide_file, 'r') as f:
            slides = f.read().splitlines()
        
        # Process each slide file
        for slide in slides:
            input_file = os.path.join(path, 'preprocessed_genes', 'HVG', f'{slide}_count_hvg.csv')
            if os.path.exists(input_file):
                df = pd.read_csv(input_file, skiprows=1)  # Skip the first row (header)
                df.to_csv(output_file, mode='a', index=False, header=False)
            # print(slide)
        print(f"Success HVG files combined for tissue: {tissue}")
    except Exception as e:
        print(f"Error combining HVG files for {tissue}: {e}")`}
                    </SyntaxHighlighter>
                  </div>
                )}
              </li>
              <li>
                <div className="flex justify-between items-center">
                  <div>
                    <strong>Gene Overlap Analysis</strong>
                    <p className="mt-1">We identify genes that are consistently present across multiple samples within the same tissue type to ensure robust cross-sample analysis.</p>
                  </div>
                  <button 
                    onClick={() => toggleSection('geneOverlap')}
                    className="flex items-center text-blue-500 hover:text-blue-700"
                  >
                    View Code {expandedSections.geneOverlap ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                {expandedSections.geneOverlap && (
                  <div className="mt-2 bg-gray-100 p-4 rounded-md overflow-auto">
                    <SyntaxHighlighter language="python" style={okaidia} showLineNumbers={true}>
                      {`def find_overlap_genes(filtered_meta, tissue):
    try:
        gene_name_overlap = []
        data = filtered_meta
        data.index = range(len(data.index))
        slides = pd.read_csv(f"../data/preprocessed_genes/slides/{tissue}_slide.csv")
        slides = slides.iloc[:, 0].tolist()
        
        i = 0
        for slide in slides:
            
            try:
                gene_exp_slide = pd.read_csv(f'../data/Visium/gene_exp/{slide}_count.csv',sep=',',nrows=1,index_col=0)
                if i == 0:
                    gene_name_overlap = gene_exp_slide.columns
                else:
                    gene_name_overlap = gene_name_overlap.intersection(gene_exp_slide.columns)
                i += 1
            except:
                pass
        
        if len(gene_name_overlap) != 0:
            save_dir = "../data/preprocessed_genes/overlap-genes"
            os.makedirs(save_dir, exist_ok=True)
            pd.DataFrame(gene_name_overlap).to_csv(f'{save_dir}/{tissue}_gene.csv',index=False,header=False)
        print(f"Success Overlap genes found for tissue: {tissue}")
    except Exception as e:
        print(f"Error finding overlap genes for {tissue}: {e}")

def extract_overlap_gene(tissue):
    try:
        gene_list = tissue+'_gene'
        slide_file = f'../data/preprocessed_genes/slides/{tissue}_slide.csv'
        with open(slide_file, 'r') as f:
            slides = f.read().splitlines()
        
        for slide in slides:
            try:
                gene_exp_slide = pd.read_csv(f'../data/Visium/gene_exp/{slide}_count.csv',sep=',',index_col=0)
                overlap_gene = pd.read_csv(f'../data/preprocessed_genes/overlap-genes/{gene_list}.csv',header=None)
                gene_exp_slide = gene_exp_slide.loc[:,overlap_gene[0]]
                os.makedirs("../data/preprocessed_genes/overlap-hvg", exist_ok=True)
                gene_exp_slide.to_csv(f'../data/preprocessed_genes/overlap-hvg/{slide}_{gene_list}.csv',sep=',')
                print(f"DONE: ../data/Visium/gene_exp/{slide}_count.csv")
            except Exception as e:
                print(f"Error in slide: {slide}: {e}")
        print(f"Success overlap genes extracted for tissue: {tissue}")
    except Exception as e:
        print(f"Error extracting overlap genes for {tissue}: {e}")`}
                    </SyntaxHighlighter>
                  </div>
                )}
              </li>
              <li>
                <div className="flex justify-between items-center">
                  <div>
                    <strong>Tissue-Specific Overlap Processing</strong>
                    <p className="mt-1">We combine data from multiple slides of the same tissue type to create a comprehensive tissue-specific gene expression profile.</p>
                  </div>
                  <button 
                    onClick={() => toggleSection('tissueOverlap')}
                    className="flex items-center text-blue-500 hover:text-blue-700"
                  >
                    View Code {expandedSections.tissueOverlap ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                {expandedSections.tissueOverlap && (
                  <div className="mt-2 bg-gray-100 p-4 rounded-md overflow-auto">
                    <SyntaxHighlighter language="python" style={okaidia} showLineNumbers={true}>
                      {`def overlap_tissue(tissue):
    try:
        # Define variables
        path = '../data/preprocessed_genes/overlap-hvg/'
        output_file = f'../data/preprocessed_genes/overlap-tissue/{tissue}_count_overlap.csv'
        header_file = f'../data/preprocessed_genes/overlap-tissue/{tissue}_header.csv'
        slide_file = f'../data/preprocessed_genes/slides/{tissue}_slide.csv'

        os.makedirs("../data/preprocessed_genes/overlap-tissue", exist_ok=True)
        # Remove existing output file if it exists
        if os.path.exists(output_file):
            os.remove(output_file)
        
        # Remove existing header file if it exists
        if os.path.exists(header_file):
            os.remove(header_file)

        # Read slide names
        with open(slide_file, 'r') as file:
            slides = file.read().splitlines()

        # Process slides
        missing_slides = []
        header_saved = False

        for slide in slides:
            input_file = os.path.join(path, f"{slide}_{tissue}_gene.csv")
        
            if os.path.isfile(input_file):
                # Save header from the first valid file
                if not header_saved:
                    header_df = pd.read_csv(input_file, nrows=1)
                    header_df.to_csv(header_file, index=False)
                    header_saved = True
                
                df = pd.read_csv(input_file, skiprows=1)  # Skip the first row (header)
                df.to_csv(output_file, mode='a', index=False, header=False)  # Append without header
            else:
                missing_slides.append(slide)
        print(f"Success overlapped tissue: {tissue}")
    except Exception as e:
        print(f"Error overlapping {tissue}: {e}")`}
                    </SyntaxHighlighter>
                  </div>
                )}
              </li>
              <li>
                <div className="flex justify-between items-center">
                  <div>
                    <strong>Tissue-Specific HVG Extraction</strong>
                    <p className="mt-1">For each tissue type, we extract a final set of 100 highly variable genes that best represent the tissue's expression profile, enabling focused analysis of tissue-specific patterns.</p>
                  </div>
                  <button 
                    onClick={() => toggleSection('overlapHvg')}
                    className="flex items-center text-blue-500 hover:text-blue-700"
                  >
                    View Code {expandedSections.overlapHvg ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                {expandedSections.overlapHvg && (
                  <div className="mt-2 bg-gray-100 p-4 rounded-md overflow-auto">
                    <SyntaxHighlighter language="python" style={okaidia} showLineNumbers={true}>
                      {`def overlap_hvg(tissue):
    try:
        # Load the header information
        header_file = f'../data/preprocessed_genes/overlap-tissue/{tissue}_header.csv'
        if os.path.exists(header_file):
            header_df = pd.read_csv(header_file)
            original_gene_names = header_df.columns.tolist()
        else:
            print(f"Warning: Header file not found for {tissue}")
            original_gene_names = None
        
        # Here we take input of combined gene expression of one tissue type
        gene_exp_slide = pd.read_csv(f'../data/preprocessed_genes/overlap-tissue/{tissue}_count_overlap.csv',sep=',',index_col=0,header=None)
        
        # Create a mapping between column indices and gene names (if available)
                      column_mapping = {}
        if original_gene_names is not None:
            for i in range(gene_exp_slide.shape[1]):
                if i < len(original_gene_names):
                    column_mapping[f'gene{i}'] = original_gene_names[i]
                else:
                    column_mapping[f'gene{i}'] = f'Unknown_Gene_{i}'
        
        # Rename columns for processing
        gene_exp_slide.columns = ['gene'+str(i) for i in range(gene_exp_slide.shape[1])]

        adata = sc.AnnData(gene_exp_slide)
        sc.pp.filter_cells(adata, min_genes=1)
        sc.pp.filter_genes(adata, min_cells=1)
        # Normalizing to median total counts
        sc.pp.normalize_total(adata)
        # Logarithmize the data
        sc.pp.log1p(adata)
        sc.pp.highly_variable_genes(adata, n_top_genes=100)
        
        # Track which genes are kept
        retained_genes = []
        for i, (gene, is_hvg) in enumerate(zip(adata.var_names, adata.var.highly_variable)):
            if is_hvg:
                actual_gene_name = column_mapping.get(gene, gene) if column_mapping else gene
                retained_genes.append((gene, actual_gene_name))
        
        # sort genes by highly_variable
        adata_hvg = adata[:, adata.var.highly_variable]
        hvg = adata_hvg.X
        hvg = pd.DataFrame(hvg)
        hvg.index = adata_hvg.obs.index
        
        # Save the retained genes information
        os.makedirs("../data/all_genes", exist_ok=True)
        retained_df = pd.DataFrame(retained_genes, columns=['internal_name', 'original_gene_name'])
        retained_df.to_csv(f'../data/all_genes/{tissue}_retained_genes.csv', index=False)
        
        # Save the processed HVG data
        hvg.to_csv(f'../data/all_genes/{tissue}_count_overlap_hvg.csv', sep=',')
        print(f"Success overlapped hvg tissue: {tissue}")
        print(f"Retained {len(retained_genes)} out of {gene_exp_slide.shape[1]} genes")
    except Exception as e:
        print(f"Error overlapping hvg {tissue}: {e}")`}
                    </SyntaxHighlighter>
                  </div>
                )}
              </li>
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Model Architecture</CardTitle>
            <CardDescription>Technical details of our AI model</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              TissueInsight uses a deep learning architecture optimized for spatial transcriptomics data analysis:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Input:</strong> Preprocessed gene expression matrices from our HVG pipeline</li>
              <li><strong>Encoder:</strong> Multiple attention layers that capture relationships between genes and their spatial context</li>
              <li><strong>Feature Extraction:</strong> Specialized layers for detecting tissue-specific gene expression patterns</li>
              <li><strong>Visualization:</strong> Dimensionality reduction techniques for intuitive data exploration</li>
            </ul>
            <p className="mt-4">
              Our model is trained to identify meaningful patterns in gene expression data while being robust to batch effects and technical variations inherent in spatial transcriptomics experiments.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Using the Analysis Platform</CardTitle>
            <CardDescription>How to interact with TissueInsight</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              You can analyze spatial transcriptomics data through our interface by:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Uploading new tissue samples in standard formats (10x Visium, etc.)</li>
              <li>Selecting tissue types for comparative analysis</li>
              <li>Exploring gene expression patterns through interactive visualizations</li>
              <li>Querying specific genes or biological pathways of interest</li>
              <li>Generating reports highlighting key findings in your data</li>
            </ul>
            <p className="mt-4">
              The platform uses your input data along with our pre-trained models to provide contextual analysis of gene expression patterns.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Reference</CardTitle>
            <CardDescription>Technical details for developers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>Our platform provides the following API endpoints:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <code>/upload-gene-data</code> (POST): Upload spatial transcriptomics data for analysis
              </li>
              <li>
                <code>/chat</code> (POST): Ask specific questions about your data
              </li>
            </ul>
            <p className="mt-4">
              For detailed API documentation, including request and response formats, please refer to our developer guide or contact our development team.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}