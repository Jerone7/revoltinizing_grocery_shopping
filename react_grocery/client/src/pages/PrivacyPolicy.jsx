import { useEffect, useState } from "react";
import Footer from "../components/Footer";
import { api } from "../services/api";
import { buildVisibleUniqueCategoryMap } from "../utils/categoryVisibility";
import "./PrivacyPolicy.css";

const PrivacyPolicy = () => {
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

    const personalInfo = [
        "Name",
        "Email address",
        "Phone number",
        "Shipping address",
    ];

    const usagePoints = [
        "To process and deliver your orders",
        "To communicate updates and offers",
        "To improve our website and services",
    ];

    const essentialDetails = [
        {
            title: "Store Name",
            value: "NELLAI MADHA STORE",
        },
        {
            title: "Data We Collect",
            value: "Name, email address, phone number, and shipping address",
        },
        {
            title: "Why We Collect It",
            value: "To process orders, improve services, and communicate important updates",
        },
        {
            title: "Sharing Policy",
            value: "We do not sell or share personal information except for delivery needs or legal purposes",
        },
        {
            title: "Security Commitment",
            value: "We use secure technologies to protect customer data",
        },
        {
            title: "User Consent",
            value: "By using our website, you agree to this Privacy Policy",
        },
    ];

    return (
        <div className="privacy-page">
            <section className="privacy-hero">
                <div className="privacy-hero__content">
                    <span className="privacy-hero__eyebrow">Privacy Policy</span>
                    <h1>Your Privacy Matters at NELLAI MADHA STORE</h1>
                    <p>
                        At NELLAI MADHA STORE, we value your privacy. We are committed
                        to handling your personal information responsibly while giving
                        you a safe and reliable shopping experience.
                    </p>
                </div>
            </section>

            <section className="privacy-section">
                <div className="privacy-section__header">
                    <h2>Information We Collect</h2>
                    <p>
                        We collect personal information to help us process your orders
                        efficiently and improve our services over time.
                    </p>
                </div>

                <div className="privacy-card-grid">
                    {personalInfo.map((item) => (
                        <div key={item} className="privacy-card">
                            <span className="privacy-card__icon">+</span>
                            <p>{item}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="privacy-section">
                <div className="privacy-section__header">
                    <h2>How We Use Your Information</h2>
                    <p>
                        Your information is used only to support your orders and improve
                        your overall shopping experience.
                    </p>
                </div>

                <div className="privacy-usage-list">
                    {usagePoints.map((point) => (
                        <div key={point} className="privacy-usage-item">
                            <span className="privacy-usage-item__dot" />
                            <p>{point}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="privacy-section privacy-section--policy">
                <div className="privacy-section__header">
                    <h2>Our Privacy Commitment</h2>
                    <p>
                        We do not sell or share your personal information with third
                        parties except when it is required for order delivery or legal
                        purposes. We use secure technologies to protect your data. By
                        using our website, you agree to this Privacy Policy.
                    </p>
                </div>

                <div className="privacy-details-grid">
                    {essentialDetails.map((detail) => (
                        <div key={detail.title} className="privacy-detail-card">
                            <span className="privacy-detail-card__label">{detail.title}</span>
                            <p>{detail.value}</p>
                        </div>
                    ))}
                </div>
            </section>

            <Footer categories={categories} />
        </div>
    );
};

export default PrivacyPolicy;
