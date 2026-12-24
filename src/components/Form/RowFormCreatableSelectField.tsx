import React, { useMemo, useRef, useState } from "react";
import CreatableSelect from "react-select/creatable";

interface OptionType {
    value: string | number;
    label: string;
}

interface CreatableSelectFieldProps {
    name: string;
    label: string;
    options: OptionType[];
    value: string | number;
    onChange: (selectedOption: OptionType | null, name: string) => void;
    error?: string;
    required?: boolean;
    isLoading?: boolean;
    pgNo?: number;
    formData?: any;
    onMenuScroll?: (formData: any, pgNo?: number) => void;
    onSearch?: (text: string) => void;
    numberOnly?: boolean;
    row?: string;
    isTrue?: boolean;
    onKeyDown?: (event: React.KeyboardEvent) => void;
    col1?: string;
    col2?: string;
    placeholder?: string;
}

const RowFormCreatableSelectField: React.FC<CreatableSelectFieldProps> = ({
    name,
    label,
    options,
    value,
    onChange,
    error,
    required = false,
    isLoading = false,
    pgNo,
    formData,
    onMenuScroll,
    onSearch,
    numberOnly = false,
    isTrue = false,
    onKeyDown,
    row = "col-md-4",
    col1 = "col-sm-5 col-4",
    col2 = "col-sm-7 col-8",
    placeholder = "Select or type...",
}) => {
    const typedText = useRef("");
    const [inputValue, setInputValue] = useState(""); 
    const selectedValue =
        value !== "" && value !== null && value !== undefined
            ? options.find((o) => String(o.value) === String(value)) ?? {
                  value,
                  label: String(value),
              }
            : null;
 
    const handleBlur = () => {
        const text = typedText.current.trim();
        typedText.current = "";
        if (!text) return;

        const match = options.find(
            (o) => String(o.label).toLowerCase() === text.toLowerCase()
        );
        onChange(match ?? { value: text, label: text }, name);
    };

    const selectStyles = useMemo(
        () => ({
            container: (base: any) => ({
                ...base,
                borderRadius: 0,
                minWidth: "100%",
            }),
            control: (base: any, state: any) => ({
                ...base,
                borderRadius: "0px",
                minWidth: "103%",
                boxSizing: "border-box",
                height: "calc(1em + .50rem + 5px)",
                minHeight: "calc(1em + .50rem + 9px)",
                fontSize: "11px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0",
                borderColor: state.isDisabled
                    ? "#e9ecef"
                    : error
                      ? "#dc3545"
                      : state.isFocused
                        ? "#86b7fe"
                        : "#ced4da",
                "&:hover": {
                    borderColor: error ? "#dc3545" : "#86b7fe",
                },
            }),
            menuPortal: (base: any) => ({ ...base, zIndex: 9999 }),
            menuList: (base: any) => ({ ...base, fontSize: "11px", padding: 0 }),
            dropdownIndicator: (base: any) => ({
                ...base,
                padding: "0 4px",
                marginTop: "2px",
                alignSelf: "center",
            }),
            clearIndicator: (base: any) => ({ ...base, padding: "0 2px" }),
        }),
        [error]
    );

    return (
        <div className={`form-group ${row} d-flex`}>
            <label
                htmlFor={name}
                className={`col-form-label ${col1}`}
                style={{ padding: 0, fontSize: "10px", fontWeight: "bold" }}
            >
                {label}
                {required && <span className="text-danger text-bold">*</span>}
            </label>

            <div className={col2}>
                <CreatableSelect<OptionType>
                    className={`select_height w-100 custome-border ${error ? "is-invalid" : ""}`}
                    inputId={name}
                    name={name}
                    options={options}
                    value={selectedValue}
                    placeholder={placeholder}
                    inputValue={inputValue}
                    onChange={(selectedOption) => {
                        typedText.current = "";
                        onChange(selectedOption, name);
                    }}
                    onInputChange={(text, { action }) => {
                        if (action === "input-change") {
                            const clean = numberOnly ? text.replace(/\D/g, "") : text;
                            setInputValue(clean);
                            typedText.current = clean;
                            onSearch?.(clean);
                            return;
                        }
                        setInputValue("");
                        if (action === "menu-close") {
                            typedText.current = "";
                            onSearch?.("");
                        }
                    }}
                    onBlur={handleBlur}
                    formatCreateLabel={(text) => `Use "${text}"`}
                    isClearable
                    isLoading={isLoading}
                    isDisabled={isTrue}
                    onKeyDown={onKeyDown}
                    onMenuScrollToBottom={() => onMenuScroll?.(formData, pgNo)}
                    menuPortalTarget={document.body}
                    styles={selectStyles}
                />

                {error && (
                    <span className="text-danger" style={{ fontSize: "11px" }}>
                        {error}
                    </span>
                )}
            </div>
        </div>
    );
};

export default RowFormCreatableSelectField;