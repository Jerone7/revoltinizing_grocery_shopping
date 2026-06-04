import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import "./OrderInvoiceModal.css";

const formatStatusLabel = (status) => {
    const s = String(status || "pending").toLowerCase();
    if (s === "cancelled_by_customer") return "Cancelled by Customer";
    return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
};

const OrderInvoiceModal = ({ order, onClose }) => {
    const invoiceRef = useRef(null);
    const [downloading, setDownloading] = useState(false);

    if (!order) return null;

    const items = order.items || [];
    const statusClass = `invoice-status--${String(order.status || "pending").toLowerCase()}`;

    const handleDownloadPDF = async () => {
        if (!invoiceRef.current) return;
        setDownloading(true);

        try {
            const canvas = await html2canvas(invoiceRef.current, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false,
            });

            const imgData = canvas.toDataURL("image/png");
            const imgWidth = 190;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            const pdf = new jsPDF("p", "mm", "a4");
            const pageHeight = pdf.internal.pageSize.getHeight();
            let heightLeft = imgHeight;
            let position = 10;

            pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
            heightLeft -= pageHeight - 20;

            while (heightLeft > 0) {
                position = heightLeft - imgHeight + 10;
                pdf.addPage();
                pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`NM-Store-Order-${order.id}.pdf`);
        } catch (err) {
            console.error("PDF generation failed:", err);
            alert("Failed to download invoice. Please try again.");
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="invoice-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="invoice-card">
                {/* Header */}
                <div className="invoice-header">
                    <div className="invoice-header-title">
                        <span className="invoice-icon">🧾</span>
                        Invoice — Order #{order.id}
                    </div>
                    <button className="invoice-close-btn" onClick={onClose} aria-label="Close invoice">
                        ✕
                    </button>
                </div>

                {/* Printable invoice area */}
                <div ref={invoiceRef}>
                    {/* Meta info */}
                    <div className="invoice-meta">
                        <div className="invoice-meta-item">
                            <span className="invoice-meta-label">👤 Customer</span>
                            <span className="invoice-meta-value">{order.user_email || "Guest"}</span>
                        </div>
                        <div className="invoice-meta-item">
                            <span className="invoice-meta-label">📅 Date Placed</span>
                            <span className="invoice-meta-value">
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric", month: "short", year: "numeric",
                                })}, {new Date(order.created_at).toLocaleTimeString("en-IN", {
                                    hour: "2-digit", minute: "2-digit",
                                })}
                            </span>
                        </div>
                        <div className="invoice-meta-item">
                            <span className="invoice-meta-label">📦 Status</span>
                            <span className={`invoice-status-badge ${statusClass}`}>
                                {formatStatusLabel(order.status)}
                            </span>
                        </div>
                    </div>

                    {/* Items table */}
                    <div className="invoice-items-section">
                        <div className="invoice-items-title">
                            Order Items
                            <span className="invoice-items-count">{items.length}</span>
                        </div>

                        <table className="invoice-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Qty</th>
                                    <th>Price</th>
                                    <th>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="invoice-product-cell">
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.product_name}
                                                        className="invoice-product-img"
                                                    />
                                                ) : (
                                                    <div className="invoice-product-placeholder">📦</div>
                                                )}
                                                <span className="invoice-product-name">{item.product_name}</span>
                                            </div>
                                        </td>
                                        <td>{item.quantity}</td>
                                        <td>Rs. {Number(item.price).toFixed(2)}</td>
                                        <td>Rs. {(item.quantity * item.price).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="invoice-totals">
                        <div className="invoice-total-row">
                            <span>Item Total</span>
                            <span>Rs. {Number(order.item_total).toFixed(2)}</span>
                        </div>
                        <div className="invoice-total-row">
                            <span>Delivery Charge</span>
                            <span>Rs. {Number(order.delivery_charge).toFixed(2)}</span>
                        </div>
                        <div className="invoice-total-row">
                            <span>Handling Charge</span>
                            <span>Rs. {Number(order.handling_charge).toFixed(2)}</span>
                        </div>
                        <div className="invoice-total-row invoice-grand-total">
                            <span>Grand Total</span>
                            <span>Rs. {Number(order.grand_total).toFixed(2)}</span>
                        </div>
                    </div>

                    {/* Delivery Address */}
                    {order.delivery_address && (
                        <div className="invoice-info-section">
                            <div className="invoice-info-block">
                                <div className="invoice-info-title">
                                    📍 Delivery Address
                                </div>
                                <div className="invoice-info-text">{order.delivery_address}</div>
                            </div>
                        </div>
                    )}

                    {/* Payment Details */}
                    {(order.payment_details || order.payment_method) && (
                        <div className="invoice-info-section">
                            <div className="invoice-info-block">
                                <div className="invoice-info-title">
                                    💳 Payment Details ({order.payment_method?.toUpperCase()})
                                </div>
                                {order.payment_details && (
                                    <div className="invoice-info-text">
                                        {typeof order.payment_details === "string"
                                            ? order.payment_details
                                            : JSON.stringify(order.payment_details)}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="invoice-footer">
                    <button className="invoice-close-footer-btn" onClick={onClose}>
                        Close
                    </button>
                    <button
                        className="invoice-download-btn"
                        onClick={handleDownloadPDF}
                        disabled={downloading}
                    >
                        {downloading ? (
                            <>⏳ Generating...</>
                        ) : (
                            <>📥 Download PDF</>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OrderInvoiceModal;
