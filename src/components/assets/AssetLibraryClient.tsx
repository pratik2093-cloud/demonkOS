"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import { ExternalLink, FolderOpen, Trash2, Plus, Code2, Play, FileText, Triangle, Cloud, Link as LinkIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface Asset {
  id: string
  project_id: string
  name: string
  asset_type: string
  url: string | null
  category: string
  created_at: string
}

interface AssetLibraryClientProps {
  projectId: string
  initialAssets: Asset[]
  role: string
}

const getAssetIcon = (type: string) => {
  switch (type) {
    case "FIGMA":   return <Triangle className="w-5 h-5 text-purple-500" />
    case "DRIVE":   return <Cloud className="w-5 h-5 text-blue-500" />
    case "NOTION":  return <FileText className="w-5 h-5 text-slate-300" />
    case "GITHUB":  return <Code2 className="w-5 h-5 text-white" />
    case "YOUTUBE": return <Play className="w-5 h-5 text-red-500" />
    case "LINK":
    default: return <LinkIcon className="w-5 h-5 text-emerald-500" />
  }
}

export function AssetLibraryClient({ projectId, initialAssets, role }: AssetLibraryClientProps) {
  const router = useRouter()
  const [assets, setAssets] = useState<Asset[]>(initialAssets)
  const [prevInitialAssets, setPrevInitialAssets] = useState(initialAssets)
  if (prevInitialAssets !== initialAssets) {
    setPrevInitialAssets(initialAssets)
    setAssets(initialAssets)
  }
  const [activeCategory, setActiveCategory] = useState("ALL")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  // Form State
  const [name, setName] = useState("")
  const [assetType, setAssetType] = useState("LINK")
  const [url, setUrl] = useState("")
  const [category, setCategory] = useState("GENERAL")

  const categories = ["ALL", "MOODBOARD", "DELIVERABLE", "REFERENCE", "GENERAL"]
  const filteredAssets = activeCategory === "ALL" ? assets : assets.filter(a => a.category === activeCategory)

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, name, assetType, url, category })
      })
      const data = await res.json()

      if (data.asset) {
        setAssets([data.asset, ...assets])
        setIsDialogOpen(false)
        setName("")
        setAssetType("LINK")
        setUrl("")
        setCategory("GENERAL")
        router.refresh()
      }
    } catch (error) {
      console.error("Failed to add asset", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = (id: string) => {
    setPendingDeleteId(id)
  }

  const confirmDeleteAsset = async () => {
    if (!pendingDeleteId) return
    const id = pendingDeleteId
    try {
      const res = await fetch(`/api/assets/${id}`, { method: "DELETE" })
      if (res.ok) {
        setAssets(prev => prev.filter(a => a.id !== id))
        toast.success("Asset deleted")
        router.refresh()
      } else {
        toast.error("Failed to delete asset")
      }
    } catch (error) {
      console.error("Failed to delete asset", error)
      toast.error("Failed to delete asset")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                activeCategory === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}
            >
              {cat === "ALL" ? "All" : cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {role !== "CLIENT" && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2 whitespace-nowrap">
                <Plus className="w-4 h-4" /> Add Asset
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Asset Link</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddAsset} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Asset Name</Label>
                  <Input id="name" value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Q3 Moodboard" />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="type">Asset Type</Label>
                  <Select value={assetType} onValueChange={setAssetType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LINK">Website Link</SelectItem>
                      <SelectItem value="FIGMA">Figma File</SelectItem>
                      <SelectItem value="DRIVE">Google Drive</SelectItem>
                      <SelectItem value="NOTION">Notion Page</SelectItem>
                      <SelectItem value="GITHUB">GitHub Repo</SelectItem>
                      <SelectItem value="YOUTUBE">YouTube Video</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="url">URL</Label>
                  <Input id="url" type="url" value={url} onChange={e => setUrl(e.target.value)} required placeholder="https://..." />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GENERAL">General</SelectItem>
                      <SelectItem value="MOODBOARD">Moodboard</SelectItem>
                      <SelectItem value="DELIVERABLE">Deliverable</SelectItem>
                      <SelectItem value="REFERENCE">Reference</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Save Asset"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {filteredAssets.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-card/50 border border-border/50 rounded-lg border-dashed">
          <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
            <FolderOpen className="w-6 h-6 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-1">No assets found</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {activeCategory === "ALL" ? "Add links, Figma files, and more." : `No assets in ${activeCategory.toLowerCase()}.`}
          </p>
          {role !== "CLIENT" && (
             <Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)}>
               Add your first asset
             </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map(asset => (
            <div key={asset.id} className="group relative flex flex-col p-4 rounded-xl bg-card border border-border/50 hover:border-border transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    {getAssetIcon(asset.asset_type)}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-sm line-clamp-1" title={asset.name}>{asset.name}</span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mt-0.5">
                      {asset.category}
                    </span>
                  </div>
                </div>
                {role !== "CLIENT" && (
                  <button 
                    onClick={() => handleDelete(asset.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-all"
                    title="Delete Asset"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              <div className="mt-auto pt-3 flex items-center justify-between border-t border-border/30">
                <span className="text-xs text-muted-foreground truncate mr-4">
                  {asset.url?.replace(/^https?:\/\/(www\.)?/, '')}
                </span>
                <a 
                  href={asset.url || '#'} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors shrink-0"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDeleteId}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title="Delete asset?"
        description="This removes the asset link from the project library."
        onConfirm={confirmDeleteAsset}
      />
    </div>
  )
}
