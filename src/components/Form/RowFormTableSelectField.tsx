import React, { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "@/store/services/api";

export interface TableColumn {
    key: string;
    label: string;
    width?: string;
}

interface Props {
    name: string;
    label: string;
    url: string;  
    columns: TableColumn[];
    value: string; 
    onSelect: (row: any | null) => void;
    params?: Record<string, string>; 
    pageSize?: number;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    row?: string;
    col1?: string;
    col2?: string;
}

const RowFormTableSelectField: React.FC<Props> = ({
    name,
    label,
    url,
    columns,
    value,
    onSelect,
    params,
    pageSize = 12,
    error,
    required = false,
    disabled = false,
    row = "col-md-4",
    col1 = "col-md-3",
    col2 = "col-md-9",
}) => {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [active, setActive] = useState(0);

    const pageRef = useRef(0);
    const totalPagesRef = useRef(0);
    const loadingRef = useRef(false);
    const requestRef = useRef(0);
    const listRef = useRef<HTMLDivElement>(null);

    const extra = new URLSearchParams(params).toString();

    const load = useCallback(
        async (page: number, q: string) => {
            const id = ++requestRef.current;
            loadingRef.current = true;
            setLoading(true);
            try {
                const query = `page=${page}&size=${pageSize}&q=${encodeURIComponent(q)}`;
                const response = await apiRequest({
                    url: `${url}?${query}${extra ? `&${extra}` : ""}`,
                    method: "GET",
                });
                if (id !== requestRef.current) return; 

                const content = response?.content || [];
                setRows((prev) => (page === 0 ? content : [...prev, ...content]));
                pageRef.current = page;
                totalPagesRef.current = response?.totalPages || 0;
            } catch (err) {
                console.error(err);
            } finally {
                if (id === requestRef.current) {
                    loadingRef.current = false;
                    setLoading(false);
                }
            }
        },
        [url, extra, pageSize]
    );
 
    useEffect(() => {
        if (!open) return;
        setRows([]);
        setActive(0);
        setLoading(true);
        loadingRef.current = true;
        const timer = setTimeout(() => load(0, search.trim()), search ? 500 : 0);
        return () => {
            clearTimeout(timer);
            requestRef.current++;
        };
    }, [open, search, load]);

    useEffect(() => {
        listRef.current
            ?.querySelector(`[data-index="${active}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [active]);

    const loadMore = () => {
        if (loadingRef.current || pageRef.current + 1 >= totalPagesRef.current) return;
        load(pageRef.current + 1, search.trim());
    };

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 30) loadMore();
    };

    const close = () => {
        setOpen(false);
        setSearch("");
    };

    const choose = (item: any) => {
        onSelect(item);
        close();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Escape" || e.key === "Tab") return close();
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) return setOpen(true);
            if (active >= rows.length - 1) loadMore();
            setActive((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter") {
            e.preventDefault();  
            if (open && rows[active]) choose(rows[active]);
        }
    };

    return (
        <div className={`form-group ${row} d-flex`}>
            <label
                htmlFor={name}
                className={`col-form-label ${col1}`}
                style={{ padding: 0, fontSize: "10px", fontWeight: "bold" }}
            >
                {label}
                {required && <span className="text-danger">*</span>}
            </label>

            <div
                className={col2}
                style={{ position: "relative" }}
                onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) close();
                }}
            >
                <div className="d-flex">
                    <input
                        id={name}
                        name={name}
                        type="text"
                        autoComplete="off"
                        className={`form-control form-control-sm rounded-0 ${error ? "is-invalid" : ""}`}
                        style={{ fontSize: "11px", padding: "0 6px" }}
                        placeholder={open ? value || "Search..." : "Select..."}
                        value={open ? search : value || ""}
                        disabled={disabled}
                        onFocus={() => setOpen(true)}
                        onClick={() => setOpen(true)}
                        onChange={(e) => {
                            setOpen(true);
                            setSearch(e.target.value);
                        }}
                        onKeyDown={handleKeyDown}
                    />
                    {value && !disabled && (
                        <button
                            type="button"
                            aria-label={`Clear ${label}`}
                            className="btn btn-sm btn-light rounded-0 py-0 px-1"
                            onClick={() => choose(null)}
                        >
                            ×
                        </button>
                    )}
                </div>

                {open && (
                    <div
                        ref={listRef}
                        tabIndex={-1}
                        onScroll={handleScroll}
                        className="bg-white border shadow"
                        style={{
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            minWidth: "max(100%, 320px)",
                            maxHeight: "220px",
                            overflowY: "auto",
                            zIndex: 9999,
                        }}
                    >
                        <table
                            className="table table-sm table-bordered table-hover mb-0"
                            style={{ fontSize: "11px" }}
                        >
                            <thead style={{ position: "sticky", top: 0 }}>
                                <tr>
                                    {columns.map((c) => (
                                        <th key={c.key} className="table-primary" style={{ width: c.width }}>
                                            {c.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((item, index) => (
                                    <tr
                                        key={index}
                                        data-index={index}
                                        className={index === active ? "table-active" : ""}
                                        style={{ cursor: "pointer" }}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => choose(item)}
                                    >
                                        {columns.map((c) => (
                                            <td key={c.key}>{item[c.key]}</td>
                                        ))}
                                    </tr>
                                ))}
                                {(loading || rows.length === 0) && (
                                    <tr>
                                        <td colSpan={columns.length} className="text-center text-muted">
                                            {loading ? "Loading..." : "No data found"}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {error && (
                    <span className="text-danger" style={{ fontSize: "11px" }}>
                        {error}
                    </span>
                )}
            </div>
        </div>
    );
};

export default RowFormTableSelectField;