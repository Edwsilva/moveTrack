import { MessageSquare } from "lucide-react"

export default function ChatPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Chat</h1>
      <p className="text-muted-foreground">Comunique-se com motoristas e clientes.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-8 text-center text-muted-foreground sm:p-12">
        <div className="flex flex-col items-center gap-2">
          <MessageSquare className="h-8 w-8" />
          <span>Nenhuma conversa ativa</span>
        </div>
      </div>
    </div>
  )
}
