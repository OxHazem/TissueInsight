"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, AlertCircle, Percent, Target, Gauge } from "lucide-react"
import { useState, useEffect } from "react"

// Types for the API response structure
type ApiResponse = {
  spots: Array<{
    confidence: number;
    prediction_class: number;
    class_probabilities: number[];
  }>;
  summary: {
    positive_count: number;
    total_spots: number;
    positive_percentage: number;
    threshold_applied: number;
    high_confidence_count: number;
  };
  status: string;
}

// Type for the summary data used in the component
type ReportSummary = {
  positive_count: number;
  total_spots: number;
  positive_percentage: number;
  threshold_applied: number;
  high_confidence_count: number;
}

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: ApiResponse | ReportSummary | null;
}

export default function ReportModal({ isOpen, onClose, reportData }: ReportModalProps) {
  const [summary, setSummary] = useState<ReportSummary | null>(null);

  useEffect(() => {
    if (!reportData) {
      setSummary(null);
      return;
    }

    console.log("ReportModal received data:", reportData);

    try {
      // Default summary with 0 values
      const defaultSummary: ReportSummary = {
        positive_count: 0,
        total_spots: 0,
        positive_percentage: 0,
        threshold_applied: 0,
        high_confidence_count: 0
      };
      
      // If reportData is the full API response, extract the summary
      if ('summary' in reportData && reportData.summary) {
        const extractedSummary = {
          positive_count: Number(reportData.summary.positive_count || 0),
          total_spots: Number(reportData.summary.total_spots || 0),
          positive_percentage: Number(reportData.summary.positive_percentage || 0),
          threshold_applied: Number(reportData.summary.threshold_applied || 0),
          high_confidence_count: Number(reportData.summary.high_confidence_count || 0)
        };
        setSummary({...defaultSummary, ...extractedSummary});
      } 
      // If reportData is already the summary object
      else if ('positive_count' in reportData || 'threshold_applied' in reportData) {
        const extractedSummary = {
          positive_count: Number(reportData.positive_count || 0),
          total_spots: Number(reportData.total_spots || 0),
          positive_percentage: Number(reportData.positive_percentage || 0),
          threshold_applied: Number(reportData.threshold_applied || 0),
          high_confidence_count: Number(reportData.high_confidence_count || 0)
        };
        setSummary({...defaultSummary, ...extractedSummary});
      }
      else {
        console.error("Invalid report data format", reportData);
        setSummary(defaultSummary);
      }
    } catch (error) {
      console.error("Error processing report data:", error);
      setSummary({
        positive_count: 0,
        total_spots: 0,
        positive_percentage: 0,
        threshold_applied: 0,
        high_confidence_count: 0
      });
    }
  }, [reportData]);

  // If modal is not open, return null
  if (!isOpen) {
    return null;
  }

  // Show loading state when summary is null
  if (!summary) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Gene Analysis Report</DialogTitle>
            <DialogDescription>Loading report data...</DialogDescription>
          </DialogHeader>
          <div className="py-8 text-center">
            <p>Loading analysis results...</p>
          </div>
          <DialogFooter>
            <Button onClick={onClose}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Gene Analysis Report</DialogTitle>
          <DialogDescription>Summary of the analysis performed on your uploaded CSV data</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Positive Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary.positive_count === 0 && summary.total_spots === 0 
                    ? "No data"
                    : summary.positive_count}
                </div>
                <p className="text-xs text-muted-foreground">Out of {summary.total_spots} total spots</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Percent className="h-4 w-4 text-blue-500" />
                  Positive Percentage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.positive_percentage.toFixed(2)}%</div>
                <div className="mt-2 h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${Math.min(summary.positive_percentage, 100)}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Target className="h-4 w-4 text-amber-500" />
                  Threshold Applied
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{(summary.threshold_applied * 100).toFixed(0)}%</div>
                <p className="text-xs text-muted-foreground">Confidence threshold for positive classification</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-purple-500" />
                  High Confidence Count
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary.high_confidence_count === 0 && summary.total_spots === 0 
                    ? "No data" 
                    : summary.high_confidence_count}
                </div>
                <p className="text-xs text-muted-foreground">Spots with high confidence predictions</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-primary" />
                Analysis Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {summary.total_spots === 0 ? (
                <p className="text-sm">
                  No data points were analyzed. This could be because the file was empty or contained no valid spots.
                  The analysis was configured with a confidence threshold of{" "}
                  <span className="font-bold">{(summary.threshold_applied * 100).toFixed(0)}%</span>.
                </p>
              ) : (
                <p className="text-sm">
                  The analysis identified <span className="font-bold">{summary.positive_count}</span> positive spots
                  out of <span className="font-bold">{summary.total_spots}</span> total spots, resulting in a positive
                  percentage of <span className="font-bold">{summary.positive_percentage.toFixed(2)}%</span>. The
                  analysis was performed with a confidence threshold of{" "}
                  <span className="font-bold">{(summary.threshold_applied * 100).toFixed(0)}%</span>, and{" "}
                  <span className="font-bold">{summary.high_confidence_count}</span> spots were classified with high
                  confidence.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}