import { TableScreen } from "@/components/table/TableScreen"

export default async function TablePage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  return <TableScreen code={code.toUpperCase()} />
}