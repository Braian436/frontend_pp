import styles from "./pageLayout.module.css";

export default function PageToolbar({ children, className = "" }) {
    return <div className={`${styles.toolbar} ${className}`.trim()}>{children}</div>;
}
