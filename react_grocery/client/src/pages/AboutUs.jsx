import { useEffect, useState } from "react";
import Footer from "../components/Footer";
import { api } from "../services/api";
import { buildVisibleUniqueCategoryMap } from "../utils/categoryVisibility";
import "./AboutUs.css";

const AboutUs = () => {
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

    const highlights = [
        "Quality groceries at affordable prices",
        "Fast and dependable delivery",
        "Excellent customer support",
        "A smooth and simple shopping experience",
    ];

    const essentialDetails = [
        {
            title: "Store Name",
            value: "NELLAI MADHA STORE",
        },
        {
            title: "Main Category",
            value: "Groceries",
        },
        {
            title: "What We Promise",
            value: "High-quality products, affordable pricing, and reliable service",
        },
        {
            title: "Customer Focus",
            value: "Customer satisfaction is always our top priority",
        },
        {
            title: "Service Goal",
            value: "To make shopping easy, quick, and trustworthy for every customer",
        },
        {
            title: "Delivery Support",
            value: "Fast delivery with responsive customer care",
        },
    ];

    return (
        <div className="about-page">
            <section className="about-hero">
                <div className="about-hero__content">
                    <span className="about-hero__eyebrow">About Us</span>
                    <h1>Welcome to NELLAI MADHA STORE</h1>
                    <p>
                        Your one-stop destination for quality products at affordable prices.
                        We are committed to giving every customer a seamless shopping
                        experience with trusted groceries, fast delivery, and excellent
                        customer service.
                    </p>
                </div>
            </section>

            <section className="about-section">
                <div className="about-section__header">
                    <h2>Who We Are</h2>
                    <p>
                        At NELLAI MADHA STORE, we continuously work to improve our
                        services and bring you the best products at the best prices.
                        Our goal is to combine quality, convenience, and care in every
                        order you place with us.
                    </p>
                </div>

                <div className="about-highlights">
                    {highlights.map((highlight) => (
                        <div key={highlight} className="about-highlight-card">
                            <span className="about-highlight-card__icon">+</span>
                            <p>{highlight}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="about-section about-section--details">
                <div className="about-section__header">
                    <h2>Essential Details Used For This Page</h2>
                    <p>
                        These are the key details that define our store and the experience
                        we want to deliver to our customers.
                    </p>
                </div>

                <div className="about-details-grid">
                    {essentialDetails.map((detail) => (
                        <div key={detail.title} className="about-detail-card">
                            <span className="about-detail-card__label">{detail.title}</span>
                            <p>{detail.value}</p>
                        </div>
                    ))}
                </div>
            </section>

            <Footer categories={categories} />
        </div>
    );
};

export default AboutUs;
