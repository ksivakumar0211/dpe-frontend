import RowFormInputField from "@/components/Form/RowFormInputField";
import React, { useEffect, useRef, useState } from "react";
import { validationRequest, ValidationRules } from "@/utils/validationRequest";
import { toast } from "react-toastify";
import RowFormCreatableSelectField from "@/components/Form/RowFormCreatableSelectField";
import RowFormSelectField from "@/components/Form/RowFormSelectField";
import RowFormTableSelectField from "@/components/Form/RowFormTableSelectField";
import {
  containerStatusOption,
  fromLocationGateInOption,
  gateInOption,
  icdFcsOption,
  securityOption,
  statusOption,
  transhipmentOption,
  voyageOption,
} from "@/pages/options";
import { setBreadcrumbs } from "@/store/slice/bredCrumbs";
import { useDispatch } from "react-redux";
import { apiRequest } from "@/store/services/api";
import { useNavigate } from "react-router-dom";

export interface Column {
  id: number;
  key: string;
  label: string;
}

const initial = {
  chitNo: "",
  txtInTime: "",
  vehicleNo: "",
  fromLocId: "",
  fromLocationName: "",
  locationName: "LOC/201",
  locationCode: "",
  impExpTrns: "",
  beSbNo: "",
  agentNames: "",
  agentCode: "",
  vesselNo: "",
  vesselName: "",
  voyageNumber: "",
  shipperName: "",
  localOrigin: "",
  portName: "",
  portCode: "",
  weightmentFlag: "N",
  securityWall: "I",
  gateInThrough: "Road",
  containerNo: "",
  containerStatus: "20,Load",
  cargoCode: "",
  cargoName: "",
  packages: "",
  quantity: "",
  linerCode: "",
  linerName: "",
  eir: "",
  icdCfsFcs: "F",
  hazardous: "N",
  customsExamination: "Y",
  shutOut: "N",
  foriegnCostal: "",
};

// EIR select karne par jo fields auto-fill hoti hain
const eirAutoFields = {
  containerNo: initial.containerNo,
  impExpTrns: initial.impExpTrns,
  containerStatus: initial.containerStatus,
  voyageNumber: initial.voyageNumber,
  vehicleNo: initial.vehicleNo,
  foriegnCostal: initial.foriegnCostal,
  vesselNo: initial.vesselNo,
  vesselName: initial.vesselName,
};

const codeNameColumns = [
  { key: "code", label: "Code", width: "30%" },
  { key: "name", label: "Name" },
];
const nameColumns = [{ key: "name", label: "Name" }];
const linerColumns = [
  { key: "partyCode", label: "Party Code", width: "30%" },
  { key: "agentName", label: "Agent Name" },
];

const Add: React.FC = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initial);
  const [errors, setErrors] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [eirData, setEirData] = useState<any[]>([]);
  const [vesselsData, setVesselsData] = useState<any[]>([]);
  const [eirSearch, setEirSearch] = useState("");
  const [eirLoading, setEirLoading] = useState(false);
  const [eirRefresh, setEirRefresh] = useState(0); 
  const eirFromList = useRef(false);

  useEffect(() => {
    dispatch(
      setBreadcrumbs([
        { label: "Container Operation", path: "" },
        { label: "Transaction", path: "" },
        { label: "Gain In - Container", path: "" },
        { label: "Add" },
      ]),
    );
  }, [dispatch]);

  const fetchChitNoData = async () => {
    try {
      const response = await apiRequest({ url: "/addGateIn", method: "GET" });
      if (response?.chitNo) {
        setFormData((prev) => ({
          ...prev,
          chitNo: response.chitNo,
          txtInTime: response.inTime,
        }));
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchChitNoData();
  }, []);
 
  useEffect(() => {
    let ignore = false;
    const term = eirSearch.trim();

    const timer = setTimeout(
      async () => {
        setEirLoading(true);
        try {
          const url = term
            ? `/get/eir?eirNo=${encodeURIComponent(term)}`
            : "/get/eir";
          const response = await apiRequest({ url, method: "GET" });
          if (!ignore) {
            const incoming = (response?.success || []).map((item: any) => ({
              value: item.eir,
              label: item.eir,
              data: item,
            })); 
            setEirData((prev) => {
              const map = new Map(prev.map((o) => [o.value, o]));
              incoming.forEach((o: any) => map.set(o.value, o));
              return Array.from(map.values());
            });
          }
        } catch (error) {
          console.error(error);
        } finally {
          if (!ignore) setEirLoading(false);
        }
      },
      term ? 500 : 0,
    );

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [eirSearch, eirRefresh]); 
  useEffect(() => {
    const voyageNo = String(formData.voyageNumber || "").trim();
    setVesselsData([]);
    if (!voyageNo) return;

    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const response = await apiRequest({
          url: `/get/vesselNo?voyageNo=${encodeURIComponent(voyageNo)}`,
          method: "GET",
        });
        if (!ignore && response?.success) {
          setVesselsData(
            response.success.map((item: any) => ({
              value: item.vesselNo,
              label: item.vesselNo,
              data: item,
            })),
          );
        }
      } catch (error) {
        console.error(error);
      }
    }, 500);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [formData.voyageNumber]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleEirChange = (selectedOption: any) => {
    const eir = selectedOption?.value ?? "";
    const data = selectedOption?.data;

    const wasFromList = eirFromList.current;
    eirFromList.current = !!data;

    setFormData((prev) => { 
      const base = wasFromList ? { ...prev, ...eirAutoFields } : { ...prev };
 
      if (!data) return { ...base, eir };

      const containerValue = `${data.containerSize},${data.loadingStatus}`;
      const container = containerStatusOption.find(
        (option) => option.value === containerValue,
      );

      return {
        ...base,
        eir,
        containerNo: data.containerNo || "",
        impExpTrns: data.impExpTrans || "",
        containerStatus: container?.value || "",
        voyageNumber: data.voyageNo || "",
        vehicleNo: data.vehicleNo || "",
        foriegnCostal: data.foreignCoastalFlag || "",
        vesselNo: "",
        vesselName: "",
      };
    });
    setErrors({});
  };

  const handleSelectChange = (selectedOption: any, name: string) => {
    const value = selectedOption?.value ?? "";

    if (name === "vesselNo") {
      setFormData((prev) => { 
        const wasFromList = vesselsData.some((v) => v.value === prev.vesselNo);
        return {
          ...prev,
          vesselNo: value,
          vesselName:
            selectedOption?.data?.vesselName ??
            (wasFromList ? "" : prev.vesselName),
        };
      });
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setErrors({});
  };

  const validationRules: ValidationRules = {
    vehicleNo: { required: true, minLength: 8, maxLength: 15 },
    fromLocationName: { required: true, minLength: 1, maxLength: 255 },
    locationName: { required: true, minLength: 2, maxLength: 255 },
    vesselName: { required: true, minLength: 2, maxLength: 255 },
    agentNames: { required: true, minLength: 2, maxLength: 255 },
    linerCode: { required: true, minLength: 2, maxLength: 15 },
    linerName: { required: true, minLength: 2, maxLength: 255 },
    containerNo: { required: true, minLength: 11, maxLength: 12 },
    quantity: { required: true, gt: true, minLength: 1, maxLength: 15 },
    portName: { required: true, minLength: 1, maxLength: 255 },
    chitNo: { required: true, minLength: 2, maxLength: 20 },
    gateInThrough: { required: true, minLength: 1, maxLength: 20 },
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { isValid, errors } = validationRequest(formData, validationRules);
    setErrors(errors);

    if (!isValid) {
      toast.error("Please fill in all mandatory fields.", {
        position: "top-right",
        autoClose: 5000,
      });
      return;
    }
    setSubmitting(true);
    const payload = {
      chitNo: formData.chitNo,
      vehicleNo: formData.vehicleNo,
      fromLocId: formData.locationCode,
      toLocId: formData.locationName,
      impExpTrns: formData.impExpTrns,
      beSbNo: formData.beSbNo,
      chAgentCode: formData.agentCode,
      vesselNo: formData.vesselNo,
      vesselName: formData.vesselName,
      voyageNo: formData.voyageNumber,
      shipperName: formData.shipperName,
      localOrigin: formData.localOrigin,
      portOfDestination: formData.portCode,
      weightmentFlag: formData.weightmentFlag,
      securityWall: formData.securityWall,
      gateInThrough: formData.gateInThrough,
      containerNo: formData.containerNo,
      containerStatus: formData.containerStatus,
      cargoName: formData.cargoCode,
      packages: formData.packages,
      quantity: formData.quantity,
      linerCode: formData.linerCode,
      linerName: formData.linerName,
      eir: formData.eir,
      icdCfsFcs: formData.icdCfsFcs,
      hazardous: formData.hazardous,
      customsExamination: formData.customsExamination,
      shutOut: formData.shutOut,
      foreignCoastalFlag: formData.foriegnCostal,
    };
    try {
      console.log("payloadpayloadpayload",payload)
      return
      const resp = await apiRequest({
        url: "/gatein",
        method: "POST",
        data: payload,
      });
      toast.success(resp.message, { position: "top-right", autoClose: 6000 });
      setFormData(initial);
      fetchChitNoData();
      eirFromList.current = false;
      setEirSearch("");
      setEirData([]);  
      setEirRefresh((n) => n + 1);
    } catch (err: any) {
      let apiError = "Something went wrong! Please try again.";
      if (err?.status === 422 && err?.data?.errors) {
        setErrors(err.data.errors);
        apiError = "Please correct the highlighted errors.";
      } else if (err?.data?.message) {
        apiError = err.data.message;
      }
      toast.error(apiError, { position: "top-right", autoClose: 6000 });
    } finally {
      setSubmitting(false);
    }
  };
 
  const setFields = (values: Partial<typeof initial>) => {
    setFormData((prev) => ({ ...prev, ...values }));
    setErrors({});
  };

  return (
    <div
      className="_rkContentBorder container-fluid py-3"
      style={{
        border: "1px solid black",
        marginTop: "7px",
        marginBottom: "70px",
      }}
    >
      <div
        className="d-flex justify-content-between align-items-center text-white px-3 py-1 mb-3 fw-bold"
        style={{ backgroundColor: "#023e8a" }}
      >
        <span style={{ fontSize: "12px" }}>
          👉 Gate In - Container &gt;&gt; Add
        </span>
      </div>

      <form onSubmit={handleFormSubmit}>
        <div className="row">
          <RowFormCreatableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="EIR"
            name="eir"
            options={eirData}
            value={formData.eir}
            error={errors.eir}
            onChange={handleEirChange}
            onSearch={setEirSearch}
            numberOnly
            isLoading={eirLoading}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Chit No"
            isDefault={true}
            name="chitNo"
            inputValue={formData.chitNo}
            error={errors.chitNo}
            required
            onChange={handleChange}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="In Time"
            isDefault={true}
            name="txtInTime"
            inputValue={formData.txtInTime}
            error={errors.txtInTime}
            required
            onChange={handleChange}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-8"
            label="Vehicle No"
            max={15}
            name="vehicleNo"
            inputValue={formData.vehicleNo}
            error={errors.vehicleNo}
            required
            onChange={handleChange}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="impExpTrns"
            label="Import/Export"
            options={transhipmentOption}
            value={formData.impExpTrns}
            error={errors.impExpTrns}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormTableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="From Location"
            name="fromLocationName"
            url="/locations"
            columns={codeNameColumns}
            value={formData.fromLocationName}
            error={errors.fromLocationName}
            required
            params={{ exclude: formData.locationName }}
            onSelect={(item) =>
              setFields({
                fromLocationName: item?.name ?? "",
                locationCode: item?.code ?? "",
              })
            }
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="locationName"
            label="To Location"
            options={fromLocationGateInOption}
            value={formData.locationName}
            error={errors.locationName}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="BE / SB No"
            max={20}
            name="beSbNo"
            inputValue={formData.beSbNo}
            error={errors.beSbNo}
            onChange={handleChange}
          />
          <RowFormTableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="CH Agent Name"
            name="agentNames"
            url="/agents"
            columns={codeNameColumns}
            value={formData.agentNames}
            error={errors.agentNames}
            required
            onSelect={(item) =>
              setFields({
                agentNames: item?.name ?? "",
                agentCode: item?.code ?? "",
              })
            }
          />
          <RowFormTableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-8"
            label="Shipper"
            name="shipperName"
            url="/shippers"
            columns={nameColumns}
            value={formData.shipperName}
            error={errors.shipperName}
            onSelect={(item) =>
              setFields({
                shipperName: item?.name ?? "",
              })
            }
          />
          <RowFormCreatableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            required
            label="Vessel No"
            name="vesselNo"
            value={formData.vesselNo}
            error={errors.vesselNo}
            onChange={handleSelectChange}
            options={vesselsData}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            label="Vessel Name"
            name="vesselName"
            inputValue={formData.vesselName}
            error={errors.vesselName}
            onChange={handleChange}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            label="Voyage No"
            name="voyageNumber"
            inputValue={formData.voyageNumber}
            error={errors.voyageNumber}
            onChange={handleChange}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Local Origin"
            max={20}
            name="localOrigin"
            inputValue={formData.localOrigin}
            error={errors.localOrigin}
            onChange={handleChange}
          />
          <RowFormTableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Port of Destination"
            name="portName"
            url="/ports"
            columns={codeNameColumns}
            value={formData.portName}
            error={errors.portName}
            required
            onSelect={(item) =>
              setFields({
                portName: item?.name ?? "",
                portCode: item?.code ?? "",
              })
            }
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="weightmentFlag"
            label="Weightment"
            options={statusOption}
            value={formData.weightmentFlag}
            error={errors.weightmentFlag}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="securityWall"
            label="Security Wall"
            options={securityOption}
            value={formData.securityWall}
            error={errors.securityWall}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="gateInThrough"
            isTrue={true}
            label="Gate In Through"
            options={gateInOption}
            value={formData.gateInThrough}
            error={errors.gateInThrough}
            onChange={handleSelectChange}
            isLoading={false}
            required
            formData={formData}
          />
        </div>

        {/* ===== CONTAINER SECTION ===== */}
        <div
          className="text-white px-3 mb-3 mt-2 fw-bold"
          style={{ backgroundColor: "#023e8a" }}
        >
          <span style={{ fontSize: "12px" }}>➤ Container</span>
        </div>

        <div className="row">
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Container No"
            max={11}
            type="stupr"
            name="containerNo"
            inputValue={formData.containerNo}
            error={errors.containerNo}
            required
            onChange={handleChange}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="containerStatus"
            label="Container Status"
            options={containerStatusOption}
            value={formData.containerStatus}
            error={errors.containerStatus}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormTableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Cargo"
            name="cargoName"
            url="/cargo"
            columns={codeNameColumns}
            value={formData.cargoName}
            error={errors.cargoName}
            onSelect={(item) =>
              setFields({
                cargoName: item?.name ?? "",
                cargoCode: item?.code ?? "",
              })
            }
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="foriegnCostal"
            isTrue={true}
            label="Voyage"
            options={voyageOption}
            value={formData.foriegnCostal}
            error={errors.foriegnCostal}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Packages"
            max={10}
            name="packages"
            inputValue={formData.packages}
            error={errors.packages}
            onChange={handleChange}
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Quantity (In MT)"
            type="number"
            max={15}
            name="quantity"
            inputValue={formData.quantity}
            error={errors.quantity}
            required
            onChange={handleChange}
          />
          <RowFormTableSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-9"
            label="Liner"
            name="linerName"
            url="/liners"
            columns={linerColumns}
            value={formData.linerName}
            error={errors.linerName}
            required
            onSelect={(item) =>
              setFields({
                linerName: item?.agentName ?? "",
                linerCode: item?.partyCode ?? "",
              })
            }
          />
          <RowFormInputField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            label="Liner Code"
            isDefault={true}
            name="linerCode"
            required
            inputValue={formData.linerCode}
            error={errors.linerCode}
            onChange={handleChange}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="icdCfsFcs"
            label="ICD/CFS/FSC"
            options={icdFcsOption}
            value={formData.icdCfsFcs}
            error={errors.icdCfsFcs}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="hazardous"
            label="Hazardous"
            options={statusOption}
            value={formData.hazardous}
            error={errors.hazardous}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="customsExamination"
            label="Custom Examination"
            options={statusOption}
            value={formData.customsExamination}
            error={errors.customsExamination}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
          <RowFormSelectField
            row="col-md-4"
            col1="col-md-3"
            col2="col-md-6"
            name="shutOut"
            label="Shut Out"
            options={statusOption}
            value={formData.shutOut}
            error={errors.shutOut}
            onChange={handleSelectChange}
            isLoading={false}
            formData={formData}
          />
        </div>

        <div className="d-flex gap-3 justify-content-end">
          <button
            type="button"
            disabled={submitting}
            className="btn btn-sm btn-secondary custom-form-control"
            onClick={() => navigate("/editGateIn")}
          >
            Back to Search Page
          </button>
          <button
            type="submit"
            className={`btn btn-success btn-sm px-4 custom-form-control position-relative ${submitting ? "loading" : ""}`}
            disabled={submitting}
            style={{ minWidth: "100px" }}
          >
            {submitting && <span className="spinner-center"></span>}
            {!submitting && <span className="btn-text">Submit</span>}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Add;