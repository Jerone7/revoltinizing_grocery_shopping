import { useEffect, useState } from "react";
import Footer from "../components/Footer";
import { api } from "../services/api";
import { buildVisibleUniqueCategoryMap } from "../utils/categoryVisibility";
import "./RefundPolicy.css";

const RefundPolicy = () => {
    const [categories, setCategories] = useState({});

    useEffect(() => {
        api.get("/categories")
            .then((res) => {
                setCategories(buildVisibleUniqueCategoryMap(res.data));
            })
            .catch((error) => {
                console.error("Error fetching categories for footer:", error);
            });
    }, []);

    const refundReasons = [
        "Damaged products",
        "Wrong items delivered",
    ];

    const essentialDetails = [
        {
            title: "Cancellation Window",
            value: "Orders can be cancelled within 5 minutes of placing the order.",
        },
        {
            title: "Shipped Orders",
            value: "Once an order has been shipped, it cannot be cancelled.",
        },
        {
            title: "Refund Eligibility",
            value: "Refunds are applicable only for damaged products or wrong items delivered.",
        },
        {
            title: "Refund Request Period",
            value: "Refund requests must be made within 7 days of delivery.",
        },
        {
            title: "Refund Processing Time",
            value: "Approved refunds are processed within 5 to 7 business days.",
        },
        {
            title: "Refund Method",
            value: "The amount will be credited to the original payment method.",
        },
    ];

    return (
        <div className="refund-page">
            <section className="refund-hero">
                <div className="refund-hero__content">
                    <span className="refund-hero__eyebrow">Refund &amp; Cancellation Policy</span>
                    <h1>Refunds, Cancellations, and Order Protection</h1>
                    <p>
                        We want every order from NELLAI MADHA STORE to arrive correctly
                        and in good condition. This policy explains when an order can be
                        cancelled and when a refund can be requested.
                    </p>
                </div>
            </section>

            <section className="refund-section">
                <div className="refund-section__header">
                    <h2>Cancellation</h2>
                    <p>
                        Orders can be cancelled within 5 minutes of placing the order.
                        Once shipped, orders cannot be cancelled.
                    </p>
                </div>
            </section>

            <section className="refund-section">
                <div className="refund-section__header">
                    <h2>Refunds</h2>
                    <p>
                        Refunds are applicable only in the following situations:
                    </p>
                </div>

                <div className="refund-list">
                    {refundReasons.map((reason) => (
                        <div key={reason} className="refund-list__item">
                            <span className="refund-list__dot" />
                            <p>{reason}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="refund-section refund-section--details">
                <div className="refund-section__header">
                    <h2>Process and Essential Details</h2>
                    <p>
                        Refund requests should be raised within the allowed time period.
                        Once approved, the refund will be processed within 5 to 7 business
                        days and credited back to the original payment method.
                    </p>
                </div>

                <div className="refund-details-grid">
                    {essentialDetails.map((detail) => (
                        <div key={detail.title} className="refund-detail-card">
                            <span className="refund-detail-card__label">{detail.title}</span>
                            <p>{detail.value}</p>
                        </div>
                    ))}
                </div>
            </section>

            <Footer categories={categories} />
        </div>
    );
};

export default RefundPolicy;
