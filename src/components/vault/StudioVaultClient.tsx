"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DesignTokensHub } from "./DesignTokensHub"
import { LegalClauseCms } from "./LegalClauseCms"
import { BrandKitView } from "./BrandKitView"
import { OperatingHandbooksView } from "./OperatingHandbooksView"
import {
  Palette,
  ShieldCheck,
  Sparkles,
  BookOpen,
  Layers,
} from "lucide-react"

export function StudioVaultClient() {
  return (
    <div className="space-y-6 animate-fade-in">
      <Tabs defaultValue="tokens" className="space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-lg flex items-center justify-start overflow-x-auto hide-scrollbar">
          <TabsList className="bg-transparent gap-1">
            <TabsTrigger value="tokens" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <Palette className="h-4 w-4 text-primary" /> Design Tokens Hub
            </TabsTrigger>
            <TabsTrigger value="clauses" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> SOW Clause CMS
            </TabsTrigger>
            <TabsTrigger value="brand" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <Sparkles className="h-4 w-4 text-amber-400" /> Studio Brand Kit
            </TabsTrigger>
            <TabsTrigger value="handbooks" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <BookOpen className="h-4 w-4 text-blue-400" /> Operating SOP Handbooks
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. Design Tokens */}
        <TabsContent value="tokens" className="animate-fade-in mt-0">
          <DesignTokensHub />
        </TabsContent>

        {/* 2. Legal Clauses */}
        <TabsContent value="clauses" className="animate-fade-in mt-0">
          <LegalClauseCms />
        </TabsContent>

        {/* 3. Brand Kit */}
        <TabsContent value="brand" className="animate-fade-in mt-0">
          <BrandKitView />
        </TabsContent>

        {/* 4. Operating Handbooks */}
        <TabsContent value="handbooks" className="animate-fade-in mt-0">
          <OperatingHandbooksView />
        </TabsContent>
      </Tabs>
    </div>
  )
}
