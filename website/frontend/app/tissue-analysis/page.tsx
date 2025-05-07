"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Microscope, Upload, Loader2, AlertCircle, ImageIcon, BarChart4, Grid2X2, FileImage } from "lucide-react"
import Image from "next/image"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function TissueAnalysisPage() {
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [serverError, setServerError] = useState(null)
  const fileInputRef = useRef(null)
  
  // API base URL for image paths
  const API_BASE_URL = "http://localhost:8000";

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImage(file)
      setPreview(URL.createObjectURL(file))
      setResult(null)
      setError(null)
      setServerError(null)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]
      setImage(file)
      setPreview(URL.createObjectURL(file))
      setResult(null)
      setError(null)
      setServerError(null)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const openFileDialog = () => {
    fileInputRef.current?.click()
  }

  const getFullImageUrl = (path) => {
    if (!path) return null;
    return `${API_BASE_URL}${path}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!image) {
      setError("Please select an image to analyze")
      return
    }

    setIsLoading(true)
    setError(null)
    setServerError(null)

    const formData = new FormData()
    formData.append("file", image)

    try {
      const response = await fetch("http://localhost:8000/analyze-tissue-image/", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        let errorMsg = "Server error occurred. Please try again later."
        
        try {
          const errorData = await response.json()
          // Check for GPU/CUDA errors in the message
          if (errorData.message && (
              errorData.message.includes("CUDA") || 
              errorData.message.includes("GPU") ||
              errorData.message.includes("cuDNN") ||
              errorData.message.includes("undefined symbol") ||
              errorData.message.includes("libcusparse")
          )) {
            errorMsg = "The system is experiencing GPU configuration issues. The administrator has been notified."
          } else {
            errorMsg = errorData.message || errorData.detail || errorMsg
          }
        } catch {}
        
        setServerError(errorMsg)
        throw new Error(errorMsg)
      }

      const data = await response.json()
      setResult(data)
      console.log("Analysis result:", data)
    } catch (err) {
      console.error("Error analyzing image:", err)
      if (!serverError && !error) {
        setError("Failed to analyze the image. Please try again.")
      }
    } finally {
      setIsLoading(false)
    }
  }

  // Determine cancer status based on positive rate
  const hasCancer = result?.spots?.positive_rate >= 0.1;

  return (
    <div className="container max-w-6xl pt-24 pb-12">
      <h1 className="text-3xl font-bold tracking-tight mb-6 flex items-center">
        <Microscope className="h-8 w-8 mr-2" />
        Tissue Analysis
      </h1>
      
      <p className="text-muted-foreground mb-8">
        Upload a tissue image to analyze for potential cancer cells. Our AI model will process the image and provide a prediction.
      </p>

      {serverError && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Server Error</AlertTitle>
          <AlertDescription>
            {serverError}
          </AlertDescription>
        </Alert>
      )}

      {/* Top section: Upload and Results Summary */}
      <div className="grid gap-6 md:grid-cols-2 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Upload Image</CardTitle>
            <CardDescription>
              Select a high-quality microscopic tissue image for analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="image-upload">Tissue Image</Label>
                  
                  <div 
                    onClick={openFileDialog}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className="flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-6 h-48 cursor-pointer relative"
                  >
                    {preview ? (
                      <div className="relative w-full h-full">
                        <Image
                          src={preview}
                          alt="Tissue preview"
                          fill
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div className="text-center">
                        <Upload className="h-10 w-10 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm text-muted-foreground">
                          Drag and drop or click to upload
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <input
                    type="file"
                    id="image-upload"
                    name="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </div>
              </div>
              
              {error && (
                <p className="text-sm text-red-500 mt-2">{error}</p>
              )}
              
              <Button
                type="submit"
                className="mt-4 w-full"
                disabled={isLoading || !image}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  "Analyze Image"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Analysis Results</CardTitle>
            <CardDescription>
              AI-powered cancer detection results
            </CardDescription>
          </CardHeader>
          <CardContent>
            {result ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <span>Prediction:</span>
                  <span className={`font-bold ${hasCancer ? "text-red-500" : "text-green-500"}`}>
                    {hasCancer ? "Cancer Detected" : "No Cancer Detected"}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Spots:</span>
                    <span className="font-medium">{result.spots?.total}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Positive:</span>
                    <span className="font-medium text-red-500">{result.spots?.positive}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Negative:</span>
                    <span className="font-medium text-green-500">{result.spots?.negative}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Confidence:</span>
                    <span className="font-medium">{result.spots?.average_probability ? 
                      `${(result.spots.average_probability * 100).toFixed(2)}%` : 'N/A'}</span>
                  </div>
                </div>
                
                {result.message && (
                  <div className="border rounded-lg p-3 mt-2">
                    <h4 className="font-medium mb-1">Analysis Summary:</h4>
                    <p className="text-sm text-muted-foreground">{result.message}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-center">
                <Microscope className="h-10 w-10 mb-2 text-gray-400" />
                <p className="text-muted-foreground">
                  {isLoading 
                    ? "Analyzing image..." 
                    : "Upload and analyze an image to see results"}
                </p>
              </div>
            )}
          </CardContent>
          {result && (
            <CardFooter className="text-xs text-muted-foreground">
              Note: This analysis is for informational purposes only and should not replace professional medical advice.
            </CardFooter>
          )}
        </Card>
      </div>

      {/* Bottom section: Visualizations */}
      {result && result.visualizations && (
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="flex items-center">
              <ImageIcon className="h-5 w-5 mr-2" />
              Analysis Visualizations
            </CardTitle>
            <CardDescription>
              Visual representations of the tissue analysis process and results
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="original" className="w-full">
              <TabsList className="grid grid-cols-4 mb-6">
                <TabsTrigger value="original" className="flex items-center">
                  <FileImage className="h-4 w-4 mr-2" />
                  Original
                </TabsTrigger>
                <TabsTrigger value="spots" className="flex items-center">
                  <Grid2X2 className="h-4 w-4 mr-2" />
                  Detected Spots
                </TabsTrigger>
                <TabsTrigger value="heatmap" className="flex items-center">
                  <BarChart4 className="h-4 w-4 mr-2" />
                  Prediction Heatmap
                </TabsTrigger>
                <TabsTrigger value="class" className="flex items-center">
                  <ImageIcon className="h-4 w-4 mr-2" />
                  Class Predictions
                </TabsTrigger>
              </TabsList>

              {/* Original Image */}
              <TabsContent value="original">
                <div className="space-y-3">
                  <h3 className="text-lg font-medium">Original Tissue Image</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    This is the original tissue image as uploaded before any processing or analysis.
                  </p>
                  <div className="relative w-full h-[400px] border rounded-md overflow-hidden">
                    {result.visualizations.original_image ? (
                      <Image 
                        src={getFullImageUrl(result.visualizations.original_image)}
                        alt="Original tissue image"
                        fill
                        className="object-contain"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground">
                        Original image not available
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Detected Spots */}
              <TabsContent value="spots">
                <div className="space-y-3">
                  <h3 className="text-lg font-medium">Detected Tissue Spots</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Shows all the spots identified and analyzed in the tissue sample. Each spot represents an area that was individually assessed.
                  </p>
                  <div className="relative w-full h-[400px] border rounded-md overflow-hidden">
                  {result.visualizations.spots_visualization ? (
                      <Image 
                        src={getFullImageUrl(result.visualizations.spots_visualization)}
                        alt="Detected tissue spots"
                        fill
                        className="object-contain"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground">
                        Spots visualization not available
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Heatmap */}
              <TabsContent value="heatmap">
                <div className="space-y-3">
                  <h3 className="text-lg font-medium">Prediction Heatmap</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Heat map showing the probability of cancer across the tissue sample. 
                    Warmer colors (red, orange) indicate higher probability of cancer.
                  </p>
                  <div className="relative w-full h-[400px] border rounded-md overflow-hidden">
                    {result.visualizations.heatmap ? (
                      <Image 
                        src={getFullImageUrl(result.visualizations.heatmap)}
                        alt="Prediction heatmap"
                        fill
                        className="object-contain"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground">
                        Heatmap not available
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Class Predictions */}
              <TabsContent value="class">
                <div className="space-y-3">
                  <h3 className="text-lg font-medium">Class Predictions</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Visual representation of the binary classification results. Shows which areas were 
                    classified as cancerous (positive) versus normal (negative).
                  </p>
                  <div className="relative w-full h-[400px] border rounded-md overflow-hidden">
                    {result.visualizations.class_predictions ? (
                      <Image 
                        src={getFullImageUrl(result.visualizations.class_predictions)}
                        alt="Class predictions visualization"
                        fill
                        className="object-contain"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground">
                        Class predictions visualization not available
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  )
}