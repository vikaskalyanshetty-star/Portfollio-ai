'use client'

import { useState } from 'react'
import { Plus, Upload, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AddHoldingModal } from '@/components/portfolio/add-holding-modal'

export function QuickActions() {
  const [addOpen, setAddOpen] = useState(false)
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" className="hidden sm:flex gap-2">
        <Upload className="w-4 h-4" />
        <span className="hidden md:block">Import CSV</span>
      </Button>
      <Button size="sm" className="gap-2" onClick={() => setAddOpen(true)}>
        <Plus className="w-4 h-4" />
        Add Holding
      </Button>
      <AddHoldingModal open={addOpen} onOpenChange={setAddOpen} />
    </div>
  )
}
