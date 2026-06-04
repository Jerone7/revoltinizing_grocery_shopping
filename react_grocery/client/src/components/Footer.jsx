import "./Footer.css";
import { Link } from "react-router-dom";
import { isVisibleCategoryName } from "../utils/categoryVisibility";

const Footer = ({ categories }) => {
    const visibleCategories = Object.entries(categories || {}).filter(([, name]) =>
        isVisibleCategoryName(name)
    );

    return (
        <footer className="footer">
            <div className="footer__inner">
                <div className="footer__col">
                    <h4>Categories</h4>
                    <ul>
                        {visibleCategories &&
                            visibleCategories
                                .slice(0, 8)
                                .map(([id, name]) => (
                                    <li key={id}>
                                        <Link to={`/category/${id}`}>{name}</Link>
                                    </li>
                                ))}
                    </ul>
                </div>
                <div className="footer__col">
                    <h4>Customer Service</h4>
                    <ul>
                        <li><Link to="/about">About Us</Link></li>
                        <li><Link to="/terms-and-conditions">Terms &amp; Conditions</Link></li>
                        <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                        <li><Link to="/refund-policy">Refund Policy</Link></li>
                    </ul>
                </div>
                <div className="footer__col footer__col--contact">
                    <h4>Contact Details</h4>
                    <div className="footer__contact-list">
                        <p><strong>Phone:</strong> +91 997675320</p>
                        <p><strong>Address:</strong>NELLAI MADHA STORE,377/75,AMBIGAI NAGAR,SURAMPATTIVALASU,,ERODE-638009.</p>
                        <p><strong>Email:</strong> jeroneakash7@gmail.com</p>
                        {/* <p><strong>Alternate Email:</strong> sales@yourstore.com</p> */}
                    </div>
                </div>
            </div>
            <div className="footer__bottom">
                <span className="footer__copyright">
                    (c) 2026 ReactGrocery. All rights reserved.
                </span>
            </div>
        </footer>
    );
};

export default Footer;
