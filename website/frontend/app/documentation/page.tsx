import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function Documentation() {
  return (
    <div className="container py-10 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Documentation</h1>

      <div className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Introduction to Gene Analysis Model</CardTitle>
            <CardDescription>Overview of our platform and capabilities</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              The Gene Analysis Model is a state-of-the-art platform designed to analyze genetic data and provide
              insights through advanced AI algorithms. Our system can process various types of genetic data, identify
              patterns, and offer interpretations based on the latest research.
            </p>
            <p>
              This documentation provides an overview of the platform's features, how to use them, and technical details
              for integration.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Upload Guidelines</CardTitle>
            <CardDescription>How to prepare and upload your genetic data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              Our platform accepts CSV files containing genetic data. The file should be structured with the following
              columns:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Gene ID (string): Unique identifier for each gene</li>
              <li>Chromosome (string): Chromosome location</li>
              <li>Position (integer): Base pair position</li>
              <li>Reference (string): Reference allele</li>
              <li>Alternate (string): Alternate allele</li>
              <li>Quality (float): Quality score</li>
              <li>Additional annotations (optional)</li>
            </ul>
            <p className="mt-4">
              Files can be uploaded through the chatbot interface. Simply drag and drop your CSV file or use the upload
              button in the chat input area.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Using the Chatbot</CardTitle>
            <CardDescription>How to interact with the AI assistant</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              Our AI chatbot can answer questions about your genetic data and provide analysis. After uploading your
              data, you can ask questions such as:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>"What are the most significant variants in my data?"</li>
              <li>"Show me genes associated with cardiovascular disease"</li>
              <li>"Explain the function of gene X"</li>
              <li>"Compare these variants with known disease markers"</li>
              <li>"Summarize the key findings in my data"</li>
            </ul>
            <p className="mt-4">
              The chatbot uses context from your uploaded data to provide personalized responses and analysis.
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
                <code>/upload-gene-data</code> (POST): Upload CSV files for analysis
              </li>
              <li>
                <code>/chat</code> (POST): Send queries to the AI model
              </li>
            </ul>
            <p className="mt-4">
              For detailed API documentation, including request and response formats, please contact our development
              team.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
