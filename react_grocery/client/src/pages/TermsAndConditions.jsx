import { useEffect, useState } from "react";
import Footer from "../components/Footer";
import { api } from "../services/api";
import { buildVisibleUniqueCategoryMap } from "../utils/categoryVisibility";
import "./TermsAndConditions.css";

const TermsAndConditions = () => {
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

    const termsList = [
        "All products listed are subject to availability",
        "Prices are subject to change without notice",
        "We reserve the right to refuse or cancel orders",
        "Users must provide accurate information while placing orders",
    ];

    const essentialDetails = [
        {
            title: "Store Name",
            value: "NELLAI MADHA STORE",
        },
        {
            title: "Availability",
            value: "All products displayed on the website depend on stock availability",
        },
        {
            title: "Pricing Policy",
            value: "Prices may change at any time without prior notice",
        },
        {
            title: "Order Rights",
            value: "The store may refuse or cancel orders when necessary",
        },
        {
            title: "Payment Policy",
            value: "All payments are processed securely through trusted payment gateways",
        },
        {
            title: "Liability",
            value: "We are not responsible for delays caused by shipping partners or unforeseen circumstances",
        },
    ];

    return (
        <div className="terms-page">
            <section className="terms-hero">
                <div className="terms-hero__content">
                    <span className="terms-hero__eyebrow">Terms &amp; Conditions</span>
                    <h1>Welcome to NELLAI MADHA STORE</h1>
                    <p>
                        By accessing and using our website, you agree to comply with the
                        following terms and conditions. These terms are designed to keep
                        your shopping experience clear, fair, and secure.
                    </p>
                </div>
            </section>

            <section className="terms-section">
                <div className="terms-section__header">
                    <h2>General Terms</h2>
                    <p>
                        Please review these important terms before placing an order with
                        NELLAI MADHA STORE.
                    </p>
                </div>

                <div className="terms-list">
                    {termsList.map((item) => (
                        <div key={item} className="terms-list__item">
                            <span className="terms-list__dot" />
                            <p>{item}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="terms-section">
                <div className="terms-section__header">
                    <h2>Payments</h2>
                    <p>
                        All payments are processed securely through trusted payment
                        gateways to help protect your purchase and personal information.
                    </p>
                </div>
            </section>

            <section className="terms-section terms-section--details">
                <div className="terms-section__header">
                    <h2>Liability and Essential Details</h2>
                    <p>
                        We are not responsible for delays caused by shipping partners or
                        unforeseen circumstances. By using this website, you agree to
                        comply with these terms.
                    </p>
                </div>

                <div className="terms-details-grid">
                    {essentialDetails.map((detail) => (
                        <div key={detail.title} className="terms-detail-card">
                            <span className="terms-detail-card__label">{detail.title}</span>
                            <p>{detail.value}</p>
                        </div>
                    ))}
                </div>
            </section>

            <Footer categories={categories} />
        </div>
    );
};

export default TermsAndConditions;
