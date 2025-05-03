import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowRight, DnaIcon as DNA } from "lucide-react"

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4 text-center">
      <div className="max-w-3xl space-y-8">
        <div className="flex justify-center">
          <DNA className="h-24 w-24 text-primary animate-pulse" />
        </div>
        <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl">Advanced Cancer Prediction Platform</h1>
        <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl">
          Unlock the secrets of genetic data with our powerful AI-driven analysis tools. Upload your data, chat with our
          model, and gain valuable insights.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button asChild size="lg">
            <Link href="/documentation">
              View Documentation
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/chatbot">
              Try the Chatbot
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
