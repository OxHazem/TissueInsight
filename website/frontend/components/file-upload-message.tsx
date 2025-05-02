import { CheckCircle, File, XCircle } from "lucide-react"

type FileUpload = {
  id: string
  name: string
  status: "uploading" | "success" | "error"
  error?: string
}

interface FileUploadMessageProps {
  file: FileUpload
}

export default function FileUploadMessage({ file }: FileUploadMessageProps) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-md border bg-primary text-primary-foreground">
        <File className="h-4 w-4" />
      </div>
      <div className="rounded-lg border p-3 bg-muted/50">
        <div className="flex items-center gap-2">
          <span className="font-medium">{file.name}</span>
          {file.status === "uploading" && (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          )}
          {file.status === "success" && <CheckCircle className="h-4 w-4 text-green-500" />}
          {file.status === "error" && <XCircle className="h-4 w-4 text-red-500" />}
        </div>
        {file.status === "error" && file.error && <p className="mt-1 text-sm text-red-500">{file.error}</p>}
      </div>
    </div>
  )
}
