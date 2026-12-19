import { useQuery } from "@tanstack/react-query"
import { jsPDF } from "jspdf"
import mainLogo from "../assets/mainLogo.png"
import { getOrderById } from "../services/paymentService"

export default function InvoiceModal({ isOpen, onClose, orderId, isAdmin = false }) {
    const {
        data: order,
        isLoading,
        isError
    } = useQuery({
        queryKey: ["order", orderId],
        queryFn: () => getOrderById(orderId),
        enabled: isOpen && Boolean(orderId)
    })
    const customer = order?.name || order?.email || `User #${order?.user_id ?? ""}`

    const handleDownload = () => {
        if (!order) return

        const pdf = new jsPDF()
        const pageWidth = pdf.internal.pageSize.getWidth()
        const pageHeight = pdf.internal.pageSize.getHeight()
        let y = 20

        pdf.setFontSize(18)
        pdf.text("Padel Pulse Invoice", 14, y)
        y += 14
        pdf.setFontSize(11)

        const addLine = (label, value) => {
            const lines = pdf.splitTextToSize(label, pageWidth - 60)
            const height = Math.max(lines.length, 1) * 7
            if (y + height > pageHeight - 20) {
                pdf.addPage()
                y = 20
            }
            pdf.text(lines, 14, y)
            pdf.text(String(value), pageWidth - 14, y, { align: "right" })
            y += height
        }

        addLine("Order", `#${order.id}`)
        addLine("Customer", customer)
        addLine("Date", order.created_at ? new Date(order.created_at).toLocaleDateString() : "—")
        addLine("Payment", order.payment_method || (order.stripe_payment_intent_id ? "Card" : "—"))
        addLine("Status", order.status || "—")
        y += 3
        pdf.line(14, y, pageWidth - 14, y)
        y += 8
        addLine("Items", "")

        for (const item of order.items || []) {
            const name = item.product_name || `Product #${item.product_id}`
            const lineTotal = Number(item.price) * Number(item.quantity)
            addLine(`${name} x ${item.quantity}`, `PKR ${lineTotal.toLocaleString()}`)
        }

        y += 3
        if (y + 10 > pageHeight - 20) {
            pdf.addPage()
            y = 20
        }
        pdf.line(14, y, pageWidth - 14, y)
        y += 8
        addLine("Total", `PKR ${Number(order.total_amount || 0).toLocaleString()}`)
        pdf.save(`invoice-${order.id}.pdf`)
    }

    if (!isOpen) return null

    return (
        <div className="invoice-print-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <style>{`
                @media print {
                    body * { visibility: hidden !important; }
                    .invoice-print, .invoice-print * { visibility: visible !important; }
                    .invoice-print-overlay {
                        position: static !important;
                        display: block !important;
                        padding: 0 !important;
                        background: white !important;
                    }
                    .invoice-print {
                        position: absolute !important;
                        inset: 0 auto auto 0 !important;
                        width: 100% !important;
                        max-width: none !important;
                        max-height: none !important;
                        overflow: visible !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                    }
                    .invoice-no-print { display: none !important; }
                }
            `}</style>
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="invoice-title"
                className="invoice-print max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            >
                <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
                    <div className="flex min-w-0 items-center gap-4">
                        <img src={mainLogo} alt="Padel Pulse" className="h-11 w-auto max-w-36 object-contain" />
                        <div className="border-l border-slate-200 pl-4">
                            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                                Order invoice
                            </p>
                            <h2 id="invoice-title" className="mt-1 text-lg font-bold text-slate-900">
                                #{order?.id || orderId}
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close invoice"
                        className="invoice-no-print flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        ×
                    </button>
                </header>

                {isLoading ? (
                    <div className="px-6 py-12 text-center text-sm text-slate-500 sm:px-8">
                        Loading invoice...
                    </div>
                ) : isError ? (
                    <div className="px-6 py-12 text-center text-sm text-red-600 sm:px-8">
                        Failed to load invoice. Please try again.
                    </div>
                ) : order ? (
                    <>
                        <div className="space-y-7 px-6 py-6 sm:px-8">
                            <div className="grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Billed to
                                    </p>
                                    <p className="mt-2 font-semibold text-slate-900">{customer}</p>
                                    {order.email && <p className="mt-1 text-sm text-slate-500">{order.email}</p>}
                                    {(order.address || order.city) && (
                                        <p className="mt-1 text-sm text-slate-500">
                                            {[order.address, order.city].filter(Boolean).join(", ")}
                                        </p>
                                    )}
                                </div>
                                <dl className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <dt className="text-slate-500">Date</dt>
                                        <dd className="mt-1 font-medium text-slate-900">
                                            {order.created_at ? new Date(order.created_at).toLocaleDateString() : "—"}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-slate-500">Payment</dt>
                                        <dd className="mt-1 font-medium capitalize text-slate-900">
                                            {order.payment_method || (order.stripe_payment_intent_id ? "Card" : "—")}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-slate-500">Status</dt>
                                        <dd className="mt-1 inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-800">
                                            {order.status || "—"}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div>
                                <h3 className="mb-3 text-sm font-bold text-slate-900">Order items</h3>
                                <div className="overflow-hidden rounded-xl border border-slate-200">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                            <tr>
                                                <th className="px-4 py-3 font-semibold">Product</th>
                                                <th className="px-3 py-3 text-center font-semibold">Qty</th>
                                                <th className="px-4 py-3 text-right font-semibold">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {order.items?.length ? order.items.map((item, index) => (
                                                <tr key={`${item.product_id}-${index}`}>
                                                    <td className="px-4 py-3 font-medium text-slate-800">
                                                        {item.product_name || `Product #${item.product_id}`}
                                                        <span className="mt-1 block text-xs font-normal text-slate-500">
                                                            PKR {Number(item.price).toLocaleString()} each
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3 text-center text-slate-600">
                                                        {item.quantity}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                                                        PKR {(Number(item.price) * Number(item.quantity)).toLocaleString()}
                                                    </td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan="3" className="px-4 py-8 text-center text-slate-500">
                                                        No item details available.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="ml-auto flex max-w-sm items-center justify-between rounded-xl bg-slate-950 px-5 py-4 text-white">
                                <span className="text-sm font-medium text-slate-300">Invoice total</span>
                                <span className="text-xl font-bold">
                                    PKR {Number(order.total_amount || 0).toLocaleString()}
                                </span>
                            </div>
                        </div>
                        <footer className="invoice-no-print flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:px-8">
                            <button
                                type="button"
                                onClick={handleDownload}
                                className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
                            >
                                Download PDF
                            </button>
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
                                >
                                    Print
                                </button>
                            )}
                        </footer>
                    </>
                ) : (
                    <p className="text-sm text-gray-500">Order not found.</p>
                )}
            </section>
        </div>
    )
}
