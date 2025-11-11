"use client";

import { Metrics } from "@/types";
import { Activity, Clock, Zap, Wrench } from "lucide-react";

interface MetricsPanelProps {
  metrics: Metrics;
  elapsedTime: number;
}

export function MetricsPanel({ metrics, elapsedTime }: MetricsPanelProps) {
  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const metricsData = [
    {
      label: "Tokens Pensamiento",
      value: metrics.thinkingTokens.toLocaleString(),
      icon: Activity,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-900/20",
    },
    {
      label: "Tokens Entrada",
      value: metrics.inputTokens.toLocaleString(),
      icon: Activity,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-900/20",
    },
    {
      label: "Tokens Salida",
      value: metrics.outputTokens.toLocaleString(),
      icon: Activity,
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-50 dark:bg-green-900/20",
    },
    {
      label: "Tokens Totales",
      value: metrics.totalTokens.toLocaleString(),
      icon: Zap,
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-50 dark:bg-orange-900/20",
    },
    {
      label: "Llamadas Herramientas",
      value: metrics.toolCalls.toString(),
      icon: Wrench,
      color: "text-cyan-600 dark:text-cyan-400",
      bg: "bg-cyan-50 dark:bg-cyan-900/20",
    },
    {
      label: "Tiempo Transcurrido",
      value: formatTime(elapsedTime || metrics.elapsedTime),
      icon: Clock,
      color: "text-pink-600 dark:text-pink-400",
      bg: "bg-pink-50 dark:bg-pink-900/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      {metricsData.map((metric, index) => {
        const Icon = metric.icon;
        return (
          <div
            key={index}
            className={`${metric.bg} p-4 rounded-lg border border-gray-200 dark:border-gray-700`}
          >
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-4 h-4 ${metric.color}`} />
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {metric.label}
              </p>
            </div>
            <p className={`text-2xl font-bold ${metric.color}`}>{metric.value}</p>
          </div>
        );
      })}
    </div>
  );
}
