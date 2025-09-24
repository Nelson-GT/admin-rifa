import { redirect } from "next/navigation"
import { AdminNav } from "@/components/admin-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RaffleStatsChart } from "@/components/raffle-stats-chart"
import { AddTicketDialog } from "@/components/add-ticket-dialog"
import { CreatePremio } from "@/components/nuevo-premio-dialog"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { supabase } from "@/lib/supabase-client";
import { DeletePremio } from "@/components/eliminar-premio-dialog";

interface PageProps {
  params: {
    id: string
  }
}

interface Rifa {
  id: number
  titulo: string
  detalles: string
  foto: string
  fecha_culminacion: string
  precio: number
  cantidad_boletos: number
  estado: string
  fecha_creacion: string
  boletos_vendidos: number
  boletos_disponibles: number
}

interface Premio {
  id: number
  id_rifa: number
  titulo: string
  descripcion: string
  foto_url: string
}

interface Boleto {
  id: number
  id_rifa: number
  numero_boleto: number
  nombre_comprador: string
  correo_comprador: string
  telefono_comprador: string
  cedula_comprador: string
  fecha_compra: string
}

async function getRifaById(id: string) {
  const { error: liberarBoletosError } = await supabase.rpc('liberar_boletos_reservados');
  if (liberarBoletosError) {
    console.error('Error al liberar boletos:', liberarBoletosError);
  } else {
    console.log('Boletos expirados liberados con éxito.');
  }

  const { data, error } = await supabase
    .from('Rifas')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error("Error fetching rifa:", error);
    return null;
  }
  return data;
}

async function getPremiosByRifaId(rifaId: string) {
  // Always use fallback data to avoid connection issues
  // return fallbackPremios.filter((premio) => premio.id_rifa.toString() === rifaId)
  const { data, error } = await supabase
    .from('Premios')
    .select('*')
    .eq('id_rifa', rifaId);

  if (error) {
    console.error("Error fetching premios:", error);
    return [];
  }
  return data;
}

async function getBoletosByRifaId(rifaId: string) {
  // Always use fallback data to avoid connection issues
  // return fallbackBoletos.filter((boleto) => boleto.id_rifa.toString() === rifaId)
  const { data, error } = await supabase
    .from('Boletos')
    .select('*')
    .eq('id_rifa', rifaId)
    .eq('estado', 'ocupado');

  if (error) {
    console.error("Error fetching boletos:", error);
    return [];
  }
  return data;
}

async function getBoletosDisponiblesPorRifa(rifaId: string) {
  const { data, error } = await supabase
    .from('Boletos')
    .select('*')
    .eq('id_rifa', rifaId)
    .eq('estado', 'disponible');

  if (error) {
    console.error("Error fetching boletos disponibles:", error);
    return 0;
  }

  return data?.length || 0;
}

async function getBoletosVendidosPorRifa(rifaId: string) {
  const { data, error } = await supabase
    .from('Boletos')
    .select('*')
    .eq('id_rifa', rifaId)
    .eq('estado', 'ocupado');

  if (error) {
    console.error("Error fetching boletos disponibles:", error);
    return 0;
  }

  return data?.length || 0;
}

export default async function RifaDetailPage({ params }: PageProps) {
  // Simple cookie check for demo mode
  const { cookies } = await import("next/headers")
  const cookieStore = await cookies()
  const demoToken = cookieStore.get("admin-token")
  if (!demoToken) {
    redirect("/admin")
  }

  // Comentar las llamadas a fallback y usar las nuevas funciones
  const rifa = await getRifaById(params.id)
  if (!rifa) {
    redirect("/admin/dashboard")
  }

  const premios = await getPremiosByRifaId(params.id)
  const boletos = await getBoletosByRifaId(params.id)
  const cantidadBoletosDisponibles = await getBoletosDisponiblesPorRifa(params.id);
  const cantidadBoletosVendidos = await getBoletosVendidosPorRifa(params.id);

  const stats = {
    vendidos: cantidadBoletosVendidos,
    disponibles: cantidadBoletosDisponibles,
    total: rifa.cantidad_boletos,
    reservados: (rifa.cantidad_boletos - cantidadBoletosVendidos - cantidadBoletosDisponibles),
  }

  const getStatusBadge = (estado: string) => {
    switch (estado) {
      case "activa":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-400">Activa</Badge>
      case "finalizada":
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-400">Finalizada</Badge>
      case "pendiente":
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-400">Pendiente</Badge>
      default:
        return <Badge variant="secondary">{estado}</Badge>
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminNav />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/admin/dashboard" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-4 h-4" />
              Volver al Dashboard
            </Link>
          </div>
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{rifa.titulo}</h1>
              <p className="text-gray-600 mt-2">{rifa.detalles}</p>
              <div className="flex items-center gap-4 mt-4">
                {getStatusBadge(rifa.estado)}
                <span className="text-sm text-gray-500">
                  Culmina: {new Date(rifa.fecha_culminacion).toLocaleDateString()}
                </span>
              </div>
            </div>
            <img
              src={rifa.foto || "/placeholder.svg"}
              alt={rifa.titulo}
              className="w-40 h-40 object-contain rounded-lg"
            />
          </div>
        </div>

        {/* Stats Cards and Chart */}
        <div className="flex flex-col md:flex-row gap-6 mb-8 w-full justify-between">
          {/* Stats Cards */}
          <div className="w-full md:w-1/2 flex flex-col gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Boletos Vendidos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{cantidadBoletosVendidos}</div>
                <p className="text-xs text-gray-500">Bs {(cantidadBoletosVendidos * rifa.precio).toFixed(2)} recaudados</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Boletos Disponibles</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{cantidadBoletosDisponibles}</div>
                <p className="text-xs text-gray-500">
                  {((cantidadBoletosDisponibles / stats.total) * 100).toFixed(1)}% restante
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Precio por Boleto</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">Bs {rifa.precio.toFixed(2)}</div>
                <p className="text-xs text-gray-500">Total: {stats.total.toLocaleString()} boletos</p>
              </CardContent>
            </Card>
          </div>

          {/* Chart */}
          <div className="w-full md:w-1/2 flex justify-end">
            <Card className="w-full max-w-[500px]">
              <CardHeader>
                <CardTitle className="text-lg">Distribución de Boletos</CardTitle>
              </CardHeader>
              <CardContent>
                <RaffleStatsChart stats={stats} />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Premios Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              Premios de la Rifa
              <CreatePremio rifaId={params.id} />
              </CardTitle>
            <CardDescription>Lista de premios disponibles para esta rifa</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {premios.map((premio, index) => (
                <div key={premio.id} className="border rounded-lg p-4">
                  <img
                    src={premio.foto_url || "/placeholder.svg"}
                    alt={premio.titulo}
                    className="w-full h-32 object-cover rounded mb-3"
                  />
                  <div className="flex flex-row justify-between items-end gap-3">

                    <div className="flex flex-col">
                      <h3 className="font-semibold text-lg mb-2">
                        {index + 1}° Premio: {premio.titulo}
                      </h3>
                      <p className="text-gray-600 text-sm">{premio.descripcion}</p>
                    </div>
                    <div className="flex flex-col">
                      <DeletePremio rifaId={params.id} premioId={premio.id} />
                    </div>

                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Boletos Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              Boletos Vendidos
              <AddTicketDialog rifaId={rifa.id} />
            </CardTitle>
            <CardDescription>Lista de todos los boletos vendidos para esta rifa</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número de Boleto</TableHead>
                  <TableHead>Nombre del Comprador</TableHead>
                  <TableHead>Cédula</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Fecha de Compra</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {boletos.map((boleto) => (
                  <TableRow key={boleto.id}>
                    <TableCell className="font-mono font-semibold">#{boleto.numero_boleto}</TableCell>
                    <TableCell className="font-medium">{boleto.nombre_comprador}</TableCell>
                    <TableCell>{boleto.cedula_comprador}</TableCell>
                    <TableCell>{boleto.telefono_comprador}</TableCell>
                    <TableCell>{boleto.correo_comprador}</TableCell>
                    <TableCell>{new Date(boleto.fecha_compra).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {boletos.length === 0 && (
              <div className="text-center py-8 text-gray-500">No hay boletos vendidos para esta rifa aún.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}