"use client"

import type React from "react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

interface AddTicketDialogProps {
  rifaId: number
}

export function AddTicketDialog({ rifaId }: AddTicketDialogProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    numero_boleto: "",
    nombre_comprador: "",
    correo_comprador: "",
    telefono_comprador: "",
    cedula_comprador: "",
  })
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch("/api/boletos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          id_rifa: rifaId,
          numero_boleto: Number.parseInt(formData.numero_boleto),
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Boleto agregado (Demo)",
          description: `El boleto #${formData.numero_boleto} se ha agregado exitosamente`,
        })
        setOpen(false)
        setFormData({
          numero_boleto: "",
          nombre_comprador: "",
          correo_comprador: "",
          telefono_comprador: "",
          cedula_comprador: "",
        })
        router.refresh()
      } else {
        toast({
          title: "Error",
          description: data.error || "No se pudo agregar el boleto",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error de conexión",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Agregar Boleto</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar Nuevo Boleto</DialogTitle>
          <DialogDescription>Registra manualmente un boleto vendido (Modo Demo)</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="numero_boleto">Número de boleto</Label>
            <Input
              id="numero_boleto"
              type="number"
              min="1"
              value={formData.numero_boleto}
              onChange={(e) => setFormData((prev) => ({ ...prev, numero_boleto: e.target.value }))}
              placeholder="Ej: 123"
              required
            />
          </div>

          <div>
            <Label htmlFor="nombre_comprador">Nombre del comprador</Label>
            <Input
              id="nombre_comprador"
              value={formData.nombre_comprador}
              onChange={(e) => setFormData((prev) => ({ ...prev, nombre_comprador: e.target.value }))}
              placeholder="Nombre completo"
              required
            />
          </div>

          <div>
            <Label htmlFor="cedula_comprador">Cédula</Label>
            <Input
              id="cedula_comprador"
              value={formData.cedula_comprador}
              onChange={(e) => setFormData((prev) => ({ ...prev, cedula_comprador: e.target.value }))}
              placeholder="V-12345678"
              required
            />
          </div>

          <div>
            <Label htmlFor="telefono_comprador">Teléfono</Label>
            <Input
              id="telefono_comprador"
              value={formData.telefono_comprador}
              onChange={(e) => setFormData((prev) => ({ ...prev, telefono_comprador: e.target.value }))}
              placeholder="+58-412-1234567"
            />
          </div>

          <div>
            <Label htmlFor="correo_comprador">Correo electrónico</Label>
            <Input
              id="correo_comprador"
              type="email"
              value={formData.correo_comprador}
              onChange={(e) => setFormData((prev) => ({ ...prev, correo_comprador: e.target.value }))}
              placeholder="correo@ejemplo.com"
              required
            />
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <p className="text-sm text-orange-700">
              <strong>Modo Demo:</strong> El boleto se agregará solo en la simulación.
            </p>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Agregando..." : "Agregar Boleto"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
