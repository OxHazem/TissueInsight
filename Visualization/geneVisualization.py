import os
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import plotly.express as px
import streamlit as st
import plotly.graph_objects as go
def get_slide_distribution() -> pd.DataFrame:
    # Get the current script's directory
    base_dir = os.path.dirname(__file__)

    # Build full paths relative to this script
    # data_path = os.path.join(base_dir, "brain_count_overlap_hvg_labeled.csv")
    # meta_path = os.path.join(base_dir, "..", "data", "meta_all_gene.csv")
    metadata_path = os.path.join(base_dir, "..", "data", "slide_info", "brain_slide_info.csv")
    gene_exp_dir = os.path.join(base_dir, "..", "data", "Visium", "gene_exp")

    # Load the CSVs using the constructed paths
    # data = pd.read_csv(data_path)
    # meta = pd.read_csv(meta_path)
    brain_slides = pd.read_csv(metadata_path)
    
    # Paths (based on user input)

    # Load metadata

    # Extract downloaded slide names
    downloaded_slides = {
        f.split("_count.csv")[0] for f in os.listdir(gene_exp_dir) if f.endswith("_count.csv")
    }

    # Filter metadata to downloaded slides
    filtered_slides = brain_slides[brain_slides["slide"].isin(downloaded_slides)]

    # Check required column
    if "involve_cancer" not in filtered_slides.columns:
        raise ValueError("Error: The metadata file does not contain 'involve_cancer' column!")

    # Count categories
    num_cancerous = filtered_slides["involve_cancer"].sum()
    num_healthy = len(filtered_slides) - num_cancerous

    # Build result DataFrame
    slide_counts = pd.DataFrame({
        "Category": ["Cancerous", "Healthy"],
        "Count": [num_cancerous, num_healthy]
    })

    return slide_counts

def plot_expression_histogram() -> plt.Figure:

    # Get the base directory of the current script
    base_dir = os.path.dirname(__file__)

    # Build paths relative to the current script
    cancerous_path = os.path.join(base_dir, "..", "data", "gene_analyses", "brain", "gen_exp_avg", "cancerous_per_slide_gene_expression.csv")
    healthy_path = os.path.join(base_dir, "..", "data", "gene_analyses", "brain", "gen_exp_avg", "healthy_per_slide_gene_expression.csv")

    # Load gene expression data
    cancerous_per_slide = pd.read_csv(cancerous_path, index_col=0)
    healthy_per_slide = pd.read_csv(healthy_path, index_col=0)
    # Flatten and filter outliers (>1000)
    filtered_cancerous = cancerous_per_slide.values.flatten()
    filtered_healthy = healthy_per_slide.values.flatten()

    filtered_cancerous = filtered_cancerous[filtered_cancerous <= 1000]
    filtered_healthy = filtered_healthy[filtered_healthy <= 1000]

    # Plot
    fig, ax = plt.subplots(figsize=(8, 5))
    sns.histplot(filtered_cancerous, bins=50, kde=True, color="red", label="Cancerous", ax=ax)
    sns.histplot(filtered_healthy, bins=50, kde=True, color="blue", label="Healthy", ax=ax)
    ax.axvline(x=0.01, color="black", linestyle="dashed", label="Threshold (0.01)")
    ax.set_xlabel("Gene Expression Level (Filtered)")
    ax.set_ylabel("Frequency")
    ax.set_title("Gene Expression Distribution (Outliers Removed)")
    ax.legend()

    return fig



def plot_gene_presence_distribution() -> go.Figure:
    # Get the current script's directory
    base_dir = os.path.dirname(__file__)

    # Construct full paths to the CSV files
    cancerous_path = os.path.join(base_dir, "..", "data", "gene_analyses", "brain", "gen_exp_avg", "cancerous_per_slide_gene_expression.csv")
    healthy_path = os.path.join(base_dir, "..", "data", "gene_analyses", "brain", "gen_exp_avg", "healthy_per_slide_gene_expression.csv")

    # Load the data
    cancerous = pd.read_csv(cancerous_path, index_col=0)
    healthy = pd.read_csv(healthy_path, index_col=0)
        # Parameters
    MIN_THRESHOLD = 0.01
    PRESENCE_THRESHOLD = 0.1

    # Presence masks
    cancerous_presence = (cancerous >= MIN_THRESHOLD).astype(int)
    healthy_presence = (healthy >= MIN_THRESHOLD).astype(int)

    # Count presence of each gene in cancerous and healthy
    cancerous_pct = cancerous_presence.sum(axis=1) / cancerous.shape[1]
    healthy_pct = healthy_presence.sum(axis=1) / healthy.shape[1]

    # Count low and high presence genes
    low_cancer = (cancerous_pct <= PRESENCE_THRESHOLD).sum()
    high_cancer = len(cancerous_pct) - low_cancer
    low_healthy = (healthy_pct <= PRESENCE_THRESHOLD).sum()
    high_healthy = len(healthy_pct) - low_healthy

    # Calculate percentages for the bars
    total_cancer = low_cancer + high_cancer
    total_healthy = low_healthy + high_healthy
    low_cancer_pct = (low_cancer / total_cancer) * 100
    high_cancer_pct = (high_cancer / total_cancer) * 100
    low_healthy_pct = (low_healthy / total_healthy) * 100
    high_healthy_pct = (high_healthy / total_healthy) * 100

    # Data for the Markdown table
    table_data = {
        "Tissue Type": ["Cancerous", "Healthy"],
        "Low Presence (Genes)": [low_cancer, low_healthy],
        "High Presence (Genes)": [high_cancer, high_healthy],
        "Low Presence (%)": [f"{low_cancer_pct:.2f}%", f"{low_healthy_pct:.2f}%"],
        "High Presence (%)": [f"{high_cancer_pct:.2f}%", f"{high_healthy_pct:.2f}%"]
    }

    # Convert table data to Markdown table format
    table_markdown = "| Tissue Type | Low Presence (Genes) | High Presence (Genes) |\n"
    table_markdown += "|-------------|----------------------|-----------------------|\n"
    for row in zip(table_data["Tissue Type"], table_data["Low Presence (Genes)"], table_data["High Presence (Genes)"]):
        table_markdown += f"| {row[0]} | {row[1]} | {row[2]}  |\n"
    
    # Display the Markdown table in Streamlit
    st.markdown(table_markdown)

    # Create the stacked bar chart with two bars (one for cancerous and one for healthy)
    fig = go.Figure()

    # Add bars for cancerous tissue
    fig.add_trace(go.Bar(
        x=["Cancerous"],
        y=[low_cancer],
        name="Low Presence (Cancerous)",
        marker_color="orange",
        text=[f"{low_cancer_pct:.2f}%"],  # Display percentage inside the bar
        textposition="inside"
    ))
    fig.add_trace(go.Bar(
        x=["Cancerous"],
        y=[high_cancer],
        name="High Presence (Cancerous)",
        marker_color="steelblue",
        text=[f"{high_cancer_pct:.2f}%"],  # Display percentage inside the bar
        textposition="inside"
    ))

    # Add bars for healthy tissue
    fig.add_trace(go.Bar(
        x=["Healthy"],
        y=[low_healthy],
        name="Low Presence (Healthy)",
        marker_color="orange",
        text=[f"{low_healthy_pct:.2f}%"],  # Display percentage inside the bar
        textposition="inside"
    ))
    fig.add_trace(go.Bar(
        x=["Healthy"],
        y=[high_healthy],
        name="High Presence (Healthy)",
        marker_color="steelblue",
        text=[f"{high_healthy_pct:.2f}%"],  # Display percentage inside the bar
        textposition="inside"
    ))

    # Update layout to make the bars stacked and improve presentation
    fig.update_layout(
        title="Gene Presence Distribution (Low and High Presence)",
        xaxis_title="Tissue Type",
        yaxis_title="Number of Genes",
        barmode="stack",
        showlegend=True
    )

    return fig


# def gene_category(categorized_dir):
#     """
#     Creates a Radial Bar Chart for Gene Activity Categories.
#     Each segment of the radial bar represents a percentage of the total genes.
#     """
#     # Load counts
#     high_path = os.path.join(categorized_dir, "highly_active_genes.csv")
#     mod_path = os.path.join(categorized_dir, "moderately_changed_genes.csv")
#     low_path = os.path.join(categorized_dir, "low_change_genes.csv")

#     high_count = len(pd.read_csv(high_path))
#     mod_count = len(pd.read_csv(mod_path))
#     low_count = len(pd.read_csv(low_path))
#     total = high_count + mod_count + low_count

#     # Prepare data for the Radial Bar Chart
#     categories = ["Highly Active", "Moderately Changed", "Low Change"]
#     counts = [high_count, mod_count, low_count]
#     percentages = [count / total * 100 for count in counts]  # Calculate percentage for each category
#     colors = ["#EF553B", "#00CC96", "#636EFA"]  # Custom colors for each category

#     # Create the radial bar chart
#     fig = go.Figure()

#     fig.add_trace(go.Barpolar(
#         r=percentages,  # Length of each bar corresponding to the percentage
#         theta=categories,  # Each category is represented as a segment in the circle
#         width=[25] * len(categories),  # Width of each bar (adjust for visual preference)
#         marker=dict(color=colors),  # Set custom colors for each category
#         text=categories,  # Text shown when hovering over each segment
#         hoverinfo="text+r",  # Display both text and percentage on hover
#         name="Gene Activity"
#     ))

#     # Layout customization for the radial chart
#     fig.update_layout(
#         title="Gene Activity Distribution",
#         polar=dict(
#             radialaxis=dict(showticklabels=False, ticks=""),  # Remove ticks on the radial axis
#             angularaxis=dict(showline=False, showticklabels=False)  # Remove angular axis lines and labels
#         ),
#         showlegend=False,  # Optionally, disable the legend
#         margin=dict(t=50, r=50, b=50, l=50)  # Adjust the margins for clarity
#     )

#     return fig, high_count, mod_count, low_count, total



import numpy as np
import os
import pandas as pd

def calculate_percentages(categorized_dir):
    # Calculate percentage for each category
    # Load counts
    high_path = os.path.join(categorized_dir, "highly_active_genes.csv")
    mod_path = os.path.join(categorized_dir, "moderately_changed_genes.csv")
    low_path = os.path.join(categorized_dir, "low_change_genes.csv")

    high_count = len(pd.read_csv(high_path))
    mod_count = len(pd.read_csv(mod_path))
    low_count = len(pd.read_csv(low_path))
    total = high_count + mod_count + low_count
    high_percentage = (high_count / total) * 100
    mod_percentage = (mod_count / total) * 100
    low_percentage = (low_count / total) * 100
    
    return high_percentage, mod_percentage, low_percentage, high_count, mod_count, low_count, total

def gene_category():
    categorized_dir = os.path.join(os.path.dirname(__file__), "../data/gene_analyses/brain/gene_activity/categorized_genes")

    # Calculate percentages from the counts
    high_percentage, mod_percentage, low_percentage, high_count, mod_count, low_count, total = calculate_percentages(categorized_dir)
    
    # Data for the plot
    percentages = [high_percentage, mod_percentage, low_percentage]
    categories = ['High', 'Moderate', 'Low']
    ring_colours = ['#003f5c', '#374c80', '#7a5195']
    
    # Create the plot
    max_value_full_ring = max(percentages)  # Maximum percentage for the full ring

    ring_labels = [f'{x} ({v:.2f}%)' for x, v in zip(categories, percentages)]
    data_len = len(categories)
    
    fig = plt.figure(figsize=(10, 10), facecolor='#393d5c')
    rect = [0.1, 0.1, 0.8, 0.8]
    
    # Add axis for chart background
    ax_cart = fig.add_axes(rect, facecolor='#25253c')
    ax_cart.spines[['right', 'top', 'left', 'bottom']].set_visible(False)
    ax_cart.tick_params(axis='both', left=False, bottom=False, labelbottom=False, labelleft=False)

    # Add axis for radial backgrounds
    ax_polar_bg = fig.add_axes(rect, polar=True, frameon=False)
    ax_polar_bg.set_theta_zero_location('N')
    ax_polar_bg.set_theta_direction(1)

    # Loop through each entry and plot a grey ring for background
    for i in range(data_len):
        ax_polar_bg.barh(i, max_value_full_ring * 1.5 * np.pi / 100, color='grey', alpha=0.1)
    
    # Hide all axis items
    ax_polar_bg.axis('off')

    # Add axis for radial chart for each entry
    ax_polar = fig.add_axes(rect, polar=True, frameon=False)
    ax_polar.set_theta_zero_location('N')
    ax_polar.set_theta_direction(1)

    # Adjust the number of grids and labels to match the data
    ax_polar.set_rgrids([0,1,2], labels=ring_labels, angle=0, fontsize=14, fontweight='bold', color='white', verticalalignment='center')

    # Loop through each entry to create a coloured ring
    for i in range(data_len):
        ax_polar.barh(i, percentages[i] * 1.5 * np.pi / 100, color=ring_colours[i])

    # Hide all grid elements
    ax_polar.grid(False)
    ax_polar.tick_params(axis='both', left=False, bottom=False, labelbottom=False, labelleft=True)

    # Show the plot
    plt.show()

    return fig, high_count, mod_count, low_count, total



# Load the healthy gene expression file
healthy_file =  os.path.join(os.path.dirname(__file__), "../data/gene_analyses/brain/gen_exp_avg/healthy_per_slide_gene_expression.csv")
healthy_df = pd.read_csv(healthy_file)

# Identify the gene name column (usually the first column)
gene_name_column = healthy_df.columns[0]

# Extract expression values only (exclude gene name column)
expression_only = healthy_df.drop(columns=[gene_name_column])

# Calculate the expression range for each gene
healthy_df["Expression_Range"] = expression_only.max(axis=1) - expression_only.min(axis=1)

# Function for Top 10 High Expression Genes

def top_10_high_expression():
    # Sort by Expression_Range descending
    sorted_df = healthy_df.sort_values(by="Expression_Range", ascending=False)

    # Get the top 10 genes with highest expression range
    top_10 = sorted_df.head(10)

    # Create a bar plot for top 10 high expression genes
    fig, ax = plt.subplots(figsize=(10, 6))
    bars = ax.barh(top_10[gene_name_column], top_10["Expression_Range"], color='#7a5195')
    ax.set_xlabel('Expression Range')
    ax.set_title('Top 10 Genes with Highest Expression Range')

    # Add the actual number by each bar
    for bar in bars:
        # Get the width of each bar (i.e., the expression range value)
        width = bar.get_width()
        # Add the number next to the bar
        ax.text(width + 0.5, bar.get_y() + bar.get_height() / 2, f'{width:.2f}', va='center', ha='left', fontsize=12, color='white')

    # Return the figure to be used in dashboard
    return fig


# Function for Genes with Expression Less Than 5 and Greater Than 5import plotly.express as px

# import plotly.express as px

def expression_less_than_5_greater_than_5():
    # Filter genes with expression range less than 5 and greater than 5
    less_than_5 = healthy_df[healthy_df["Expression_Range"] < 5]
    greater_than_5 = healthy_df[healthy_df["Expression_Range"] > 5]

    # Calculate counts
    less_than_5_count = len(less_than_5)
    greater_than_5_count = len(greater_than_5)

    # Prepare the data for plotting
    data = {
        'Category': ['Expression < 5', 'Expression > 5'],
        'Count': [less_than_5_count, greater_than_5_count]
    }
    df = pd.DataFrame(data)

    # Create a pie chart using Plotly Express
    fig = px.pie(df, names='Category', values='Count', 
                 title='Gene Count Based on Expression Range',
                 color='Category', 
                 color_discrete_sequence=px.colors.qualitative.Set3,
                 hole=0.3)  # Adding a hole for a donut chart look

    # Customize the layout for better presentation
    fig.update_traces(textinfo='percent+label', pull=[0, 0.1])  # Add percentages and labels

    # Return the figure to be used in the dashboard
    return fig


def top_20_highly_active_genes(final_highly_active_genes, top_n=20):
        # Filter out genes with Expression_Difference less than 5
    final_highly_active_genes = final_highly_active_genes[final_highly_active_genes["Expression_Difference"] > 5]

    # Sort by Expression_Difference (descending order)
    final_highly_active_genes = final_highly_active_genes.sort_values(by="Expression_Difference", ascending=False)

    # Select top N highly active genes for better readability
    top_genes = final_highly_active_genes.head(top_n)

    # Create a bar chart
    fig = px.bar(top_genes, x="Gene", y="Expression_Difference", 
                 title=f"Top {top_n} Highly Active Genes",
                 labels={"Expression_Difference": "Expression Difference"},
                 color="Expression_Difference",
                 color_continuous_scale="Reds")

    # Return the figure
    return fig

# Function to Analyze Low Active Genes
def low_active_genes_analysis(output_dir, top_n=20):
 
    # Load the data (final_low_active_genes file)
    final_low_active_genes = pd.read_csv(os.path.join(output_dir, "low_change_genes.csv"))

    # Calculate Expression Difference (Cancerous - Healthy)
    final_low_active_genes['Expression_Difference'] = final_low_active_genes['Cancerous_Expression'] - final_low_active_genes['Healthy_Expression']

    # Filter out genes with Expression_Difference <= 5 (low active genes)
    final_low_active_genes = final_low_active_genes[final_low_active_genes['Expression_Difference'] <= 5]

    # Sort by Expression_Difference (ascending order)
    final_low_active_genes = final_low_active_genes.sort_values(by="Expression_Difference", ascending=True)

    # Display the top 10 rows (for debugging or inspection purposes)
    # display(final_low_active_genes.head(10))  # For Streamlit or Jupyter use

    # Show the total number of genes after filtering
    st.write(f"Remaining low active genes after filtering: {len(final_low_active_genes)}")

    # Select top 'n' low active genes for better readability
    top_low_active_genes = final_low_active_genes.head(top_n)

    # Create a bar chart for low active genes
    fig = px.bar(top_low_active_genes, x="Gene", y="Expression_Difference", 
                 title=f"Top {top_n} Low Active Genes",
                 labels={"Expression_Difference": "Expression Difference"},
                 color="Expression_Difference",
                 color_continuous_scale="Blues")

    # Return the Plotly figure to be used in dashboard
    return fig



def plot_gene_expression_comparison(sorted_inactive_in_cancer, top_n=50, genes_per_subplot=10):
    """
    Plots the comparison of cancerous vs healthy expression for the top genes.
    
    Parameters:
    - sorted_inactive_in_cancer: DataFrame containing the gene expression data, with columns for "Gene", "Cancerous_Expression", and "Healthy_Expression".
    - top_n: Number of top genes to display. Default is 50.
    - genes_per_subplot: Number of genes to display in each subplot. Default is 10.
    
    Returns:
    - fig: The figure object to be used in a dashboard (e.g., with Streamlit).
    """
    
    # Select the top genes based on Healthy Expression
    top_genes = sorted_inactive_in_cancer.head(top_n)

    # Calculate the number of subplots needed
    num_subplots = (top_n + genes_per_subplot - 1) // genes_per_subplot
    
    # Define subplot layout
    fig, axes = plt.subplots(nrows=num_subplots, ncols=1, figsize=(12, 5 * num_subplots))

    # If there's only one subplot, ensure axes is iterable
    if num_subplots == 1:
        axes = [axes]

    # Plot in subplots (each with the defined number of genes)
    for i in range(num_subplots):
        ax = axes[i]

        # Select genes for this subplot
        subset = top_genes.iloc[i * genes_per_subplot: (i + 1) * genes_per_subplot]

        # Bar plot
        subset.plot(
            x="Gene",
            y=["Cancerous_Expression", "Healthy_Expression"],
            kind="bar",
            ax=ax,
            width=0.8
        )

        # Titles and labels
        ax.set_ylabel("Expression Level")
        ax.set_title(f"Genes {i * genes_per_subplot + 1} - {(i + 1) * genes_per_subplot}")
        ax.set_xticklabels(subset["Gene"], rotation=45, ha="right")

    # Adjust layout for better spacing
    plt.tight_layout()
    
    # Return the figure object for use in a dashboard
    return fig





def plot_gene_expression_comparison2():
    # List of brain tumor suppressor genes
    brain_tumor_suppressor_genes = [
        "TP53", "RB1", "PTEN", "NF1", "CDKN2A", "CDKN2B", "SMARCB1", "SMARCA4",
        "ATRX", "TSC1", "TSC2", "IDH1", "IDH2", "VHL", "PBRM1", "MEN1", "BAP1",
        "FLCN", "CIC", "SUFU"
    ]
    cancerous_file =  os.path.join(os.path.dirname(__file__),"../data/gene_analyses/brain/gen_exp_avg/cancerous_avg_gene_expression.csv")
    healthy_file =  os.path.join(os.path.dirname(__file__),"../data/gene_analyses/brain/gen_exp_avg/healthy_avg_gene_expression.csv")
    
    # Load datasets
    cancerous_df = pd.read_csv(cancerous_file, index_col=0)
    healthy_df = pd.read_csv(healthy_file, index_col=0)

    # Filter for tumor suppressor genes
    cancerous_genes = cancerous_df.loc[brain_tumor_suppressor_genes].dropna()
    healthy_genes = healthy_df.loc[brain_tumor_suppressor_genes].dropna()

    # Merge data for plotting
    expression_data = pd.DataFrame({
        "Cancerous": cancerous_genes["Cancerous_Expression"],
        "Healthy": healthy_genes["Healthy_Expression"]
    }).dropna()

    # Plot bar graph
    plt.figure(figsize=(12, 6))
    ax = expression_data.plot(kind='bar', width=0.8)
    plt.ylabel("Average Gene Expression")
    plt.xlabel("Brain Tumor Suppressor Genes")
    plt.title("Expression Levels of Brain Tumor Suppressor Genes in Cancerous vs. Healthy Samples")
    plt.xticks(rotation=45, ha="right")
    plt.legend(title="Sample Type")
    plt.tight_layout()

    # Return the figure object for use in a dashboard
    fig = plt.gcf()
    plt.show()
    
    return fig
