import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ExternalLink } from "lucide-react"

export default function Dashboard() {
  return (
    <div className="container py-10">
      <h1 className="text-3xl font-bold mb-6">Streamlit Dashboard</h1>

      <div className="grid gap-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Interactive Gene Analysis Dashboard</CardTitle>
            <CardDescription>Access our powerful Streamlit-based visualization and analysis tools</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4">
              Our interactive dashboard provides advanced visualization and analysis tools for your genetic data. Built
              with Streamlit, it offers:
            </p>
            <ul className="list-disc pl-6 space-y-2 mb-6">
              <li>Interactive gene expression visualizations</li>
              <li>Pathway analysis and enrichment tools</li>
              <li>Variant filtering and prioritization</li>
              <li>Comparative genomics features</li>
              <li>Custom report generation</li>
            </ul>
            <div className="aspect-video bg-muted/50 rounded-lg flex items-center justify-center">
              <p className="text-muted-foreground">Dashboard Preview</p>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" size="lg">
              Launch Streamlit Dashboard
              <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
