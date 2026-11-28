import styles from "./pageLayout.module.css";

export default function PageSection({
    title,
    description,
    aside,
    actions,
    children,
    className = "",
    bodyClassName = "",
    as: Tag = "section",
}) {
    const tieneCabecera = Boolean(title || description || aside || actions);

    return (
        <Tag className={`${styles.section} ${className}`.trim()}>
            {tieneCabecera && (
                <header className={styles.sectionHeader}>
                    <div className={styles.sectionTitles}>
                        {title ? <h2 className={styles.sectionTitle}>{title}</h2> : null}
                        {description ? <p className={styles.sectionDescription}>{description}</p> : null}
                    </div>
                    {aside ? <span className={styles.sectionAside}>{aside}</span> : null}
                    {actions ? <div className={styles.sectionActions}>{actions}</div> : null}
                </header>
            )}
            <div className={`${styles.sectionBody} ${bodyClassName}`.trim()}>{children}</div>
        </Tag>
    );
}
