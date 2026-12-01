import styles from "./pageLayout.module.css";

export default function PageShell({
    header,
    children,
    variant = "portal",
    className = "",
    contentClassName = "",
}) {
    return (
        <section className={`${styles.page} ${styles[variant] ?? ""} ${className}`.trim()}>
            {header ? <div className={styles.headerSlot}>{header}</div> : null}
            <div className={`${styles.content} ${contentClassName}`.trim()}>{children}</div>
        </section>
    );
}
