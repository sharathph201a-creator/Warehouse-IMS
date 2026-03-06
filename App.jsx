import { useState } from "react";

const initialData = [
  { id: 1, poNumber: "PO-2024-001", productName: "Industrial Bearings 6205", warehouseName: "Warehouse Alpha", warehouseId: "WH-A", inventoryStock: 240, inventoryCondition: "Good", totalPallets: 12, caseInventory: 480, returnInventory: 8 },
  { id: 2, poNumber: "PO-2024-002", productName: "Steel Pipe Fittings 2in", warehouseName: "Warehouse Beta", warehouseId: "WH-B", inventoryStock: 180, inventoryCondition: "Good", totalPallets: 9, caseInventory: 360, returnInventory: 4 },
  { id: 3, poNumber: "PO-2024-003", productName: "Hydraulic Seals Kit", warehouseName: "Warehouse Alpha", warehouseId: "WH-A", inventoryStock: 95, inventoryCondition: "Damaged", totalPallets: 5, caseInventory: 190, returnInventory: 15 },
  { id: 4, poNumber: "PO-2024-004", productName: "Conveyor Belt Sections", warehouseName: "Warehouse Gamma", warehouseId: "WH-C", inventoryStock: 310, inventoryCondition: "Good", totalPallets: 16, caseInventory: 620, returnInventory: 2 },
  { id: 5, poNumber: "PO-2024-005", productName: "Electrical Panel Boxes", warehouseName: "Warehouse Beta", warehouseId: "WH-B", inventoryStock: 60, inventoryCondition: "Inspect", totalPallets: 3, caseInventory: 120, returnInventory: 22 },
];

const WAREHOUSES = [
  { id: "WH-A", name: "Warehouse Alpha" },
  { id: "WH-B", name: "Warehouse Beta" },
  { id: "WH-C", name: "Warehouse Gamma" },
  { id: "WH-D", name: "Warehouse Delta" },
];
const CONDITIONS = ["Good", "Damaged", "Inspect", "Quarantine"];
const conditionColors = {
  Good: { bg: "#0d3d2e", text: "#22c984", border: "#1a5c43" },
  Damaged: { bg: "#3d1a0d", text: "#ff6b35", border: "#5c2e1a" },
  Inspect: { bg: "#2e2a0d", text: "#f0c040", border: "#4a420f" },
  Quarantine: { bg: "#1a0d3d", text: "#a78bfa", border: "#2e1a5c" },
};
const genReceiptId = () => "TRF-" + Date.now().toString(36).toUpperCase();

// ── Shared UI ─────────────────────────────────────────────────────────────────
const Overlay = ({ children }) => (
  <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",backdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:"16px" }}>
    {children}
  </div>
);
const ModalBox = ({ children, width="460px", maxH="auto" }) => (
  <div style={{ background:"#0f1117",border:"1px solid #2a2d3a",borderRadius:"16px",padding:"32px",width,maxWidth:"95vw",maxHeight:maxH,overflowY:maxH!=="auto"?"auto":"visible",boxShadow:"0 25px 80px rgba(0,0,0,0.7)",animation:"fadeIn 0.2s ease" }}>
    {children}
  </div>
);
const ModalHeader = ({ icon, color, title, sub }) => (
  <div style={{ display:"flex",alignItems:"center",gap:"12px",marginBottom:"22px" }}>
    <div style={{ width:"38px",height:"38px",borderRadius:"10px",background:color+"22",border:`1px solid ${color}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"16px",color,fontWeight:700 }}>{icon}</div>
    <div>
      <div style={{ color:"#e2e8f0",fontFamily:"'Barlow Condensed',sans-serif",fontSize:"18px",fontWeight:700,letterSpacing:"0.5px" }}>{title}</div>
      <div style={{ color:"#64748b",fontSize:"12px" }}>{sub}</div>
    </div>
  </div>
);
const InfoGrid = ({ rows }) => (
  <div style={{ background:"#161923",borderRadius:"10px",padding:"14px 16px",marginBottom:"20px",border:"1px solid #1e2433",display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px" }}>
    {rows.map(([l,v])=>(
      <div key={l}>
        <div style={{ color:"#4a5568",fontSize:"10px",fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",marginBottom:"3px" }}>{l}</div>
        <div style={{ color:"#94a3b8",fontSize:"13px",fontWeight:600 }}>{v}</div>
      </div>
    ))}
  </div>
);
const Lbl = ({ children }) => <div style={{ color:"#64748b",fontSize:"10px",fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",marginBottom:"7px" }}>{children}</div>;
const ErrBox = ({ msg }) => <div style={{ background:"#2d1515",border:"1px solid #5c2a2a",borderRadius:"8px",padding:"10px 14px",color:"#f87171",fontSize:"12px",marginBottom:"14px" }}>⚠ {msg}</div>;
const BtnRow = ({ onCancel, cancelLabel="Cancel", onConfirm, confirmLabel, confirmColor="#4d9de0", confirmBg="#0d1e30", confirmBorder="#1e3a5f", disabled=false }) => (
  <div style={{ display:"flex",gap:"10px" }}>
    <button onClick={onCancel} style={{ flex:1,padding:"11px",background:"transparent",border:"1px solid #2a2d3a",borderRadius:"8px",color:"#64748b",cursor:"pointer",fontSize:"13px",fontWeight:600 }}>{cancelLabel}</button>
    <button onClick={onConfirm} disabled={disabled} style={{ flex:2,padding:"11px",background:confirmBg,border:`1px solid ${confirmBorder}`,borderRadius:"8px",color:confirmColor,cursor:disabled?"default":"pointer",fontSize:"13px",fontWeight:700,letterSpacing:"0.5px",opacity:disabled?0.5:1 }}>{confirmLabel}</button>
  </div>
);
const inputBase = { background:"#161923",border:"1px solid #2a2d3a",borderRadius:"8px",color:"#e2e8f0",padding:"10px 14px",fontSize:"13px",outline:"none",width:"100%",boxSizing:"border-box" };

// ── Single Transfer Modal ─────────────────────────────────────────────────────
function TransferModal({ item, onClose, onSubmit }) {
  const [mode, setMode] = useState("units");
  const [qty, setQty] = useState("");
  const [targetWH, setTargetWH] = useState("");
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");

  const maxMap = { units: item.inventoryStock, pallets: item.totalPallets, cases: item.caseInventory };
  const max = maxMap[mode];
  const unitsEq = () => {
    const q = parseInt(qty)||0;
    if (mode==="units") return q;
    if (mode==="pallets") return Math.round((q/item.totalPallets)*item.inventoryStock);
    return Math.round((q/item.caseInventory)*item.inventoryStock);
  };
  const validate = () => {
    const q = parseInt(qty);
    if (!q||q<=0) { setError("Enter a valid quantity."); return false; }
    if (q>max) { setError(`Max ${max} ${mode} available.`); return false; }
    if (!targetWH) { setError("Select a destination warehouse."); return false; }
    return true;
  };
  const handleReview = () => { if(validate()) { setError(""); setStep("approve"); } };
  const handleConfirm = () => {
    setStep("success");
    const wh = WAREHOUSES.find(w=>w.id===targetWH);
    setTimeout(()=>{ onSubmit([{item,qty:parseInt(qty),mode,unitsDeducted:unitsEq(),targetWHId:targetWH,targetWHName:wh.name,notes}]); onClose(); }, 1400);
  };
  const wh = WAREHOUSES.find(w=>w.id===targetWH);

  return (
    <Overlay>
      <ModalBox width="490px">
        <ModalHeader icon="→" color="#4d9de0" title="INVENTORY TRANSFER" sub={item.productName} />
        {step==="form" && <>
          <InfoGrid rows={[["PO Number",item.poNumber],["Current Stock",item.inventoryStock+" units"],["Pallets",item.totalPallets],["Cases",item.caseInventory]]} />
          <Lbl>TRANSFER MODE</Lbl>
          <div style={{ display:"flex",gap:"6px",marginBottom:"16px" }}>
            {["units","pallets","cases"].map(m=>(
              <button key={m} onClick={()=>{setMode(m);setQty("");setError("");}} style={{ flex:1,padding:"8px",background:mode===m?"#1e3a5f":"#161923",border:`1px solid ${mode===m?"#2a5a8f":"#2a2d3a"}`,borderRadius:"7px",color:mode===m?"#4d9de0":"#4a5568",cursor:"pointer",fontSize:"11px",fontWeight:700,letterSpacing:"1px",textTransform:"uppercase" }}>{m}</button>
            ))}
          </div>
          <Lbl>DESTINATION WAREHOUSE</Lbl>
          <select value={targetWH} onChange={e=>{setTargetWH(e.target.value);setError("");}} style={{ ...inputBase,marginBottom:"14px",cursor:"pointer",appearance:"none" }}>
            <option value="">Select warehouse...</option>
            {WAREHOUSES.filter(w=>w.id!==item.warehouseId).map(w=><option key={w.id} value={w.id}>{w.name} ({w.id})</option>)}
          </select>
          <Lbl>QUANTITY ({mode.toUpperCase()} — MAX {max})</Lbl>
          <input type="number" value={qty} min="1" max={max} placeholder={`Enter ${mode} quantity`} onChange={e=>{setQty(e.target.value);setError("");}} style={{ ...inputBase,marginBottom:"8px" }} />
          {qty&&parseInt(qty)>0&&parseInt(qty)<=max&&(
            <div style={{ fontSize:"12px",color:"#4d9de0",marginBottom:"10px" }}>≈ <strong>{unitsEq()}</strong> units deducted · Remaining stock: <strong>{item.inventoryStock-unitsEq()}</strong></div>
          )}
          <Lbl>NOTES (OPTIONAL)</Lbl>
          <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Transfer reason, instructions..." style={{ ...inputBase,resize:"vertical",minHeight:"60px",marginBottom:"16px",fontFamily:"inherit" }} />
          {error&&<ErrBox msg={error}/>}
          <BtnRow onCancel={onClose} onConfirm={handleReview} confirmLabel="REVIEW TRANSFER →" />
        </>}
        {step==="approve" && <>
          <div style={{ background:"#161923",border:"1px solid #2a3a4a",borderRadius:"10px",padding:"18px",marginBottom:"20px" }}>
            <div style={{ color:"#f0c040",fontSize:"11px",fontWeight:700,letterSpacing:"1.5px",marginBottom:"14px" }}>⚠ APPROVAL REQUIRED — REVIEW DETAILS</div>
            {[["Product",item.productName],["PO Number",item.poNumber],["From",item.warehouseName],["To",wh?.name],["Transfer Qty",`${qty} ${mode}`],["Units Deducted",unitsEq()+" units"],["Remaining Stock",(item.inventoryStock-unitsEq())+" units"],...(notes?[["Notes",notes]]:[])].map(([l,v])=>(
              <div key={l} style={{ display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #1e2433" }}>
                <span style={{ color:"#4a5568",fontSize:"12px" }}>{l}</span>
                <span style={{ color:"#94a3b8",fontSize:"12px",fontWeight:600 }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ color:"#64748b",fontSize:"12px",marginBottom:"18px",lineHeight:1.6 }}>By approving, you confirm this transfer is authorized and inventory will be updated immediately.</div>
          {error&&<ErrBox msg={error}/>}
          <BtnRow onCancel={()=>setStep("form")} cancelLabel="← BACK" onConfirm={handleConfirm} confirmLabel="✓ APPROVE & TRANSFER" confirmColor="#22c984" confirmBg="#0d2e1e" confirmBorder="#1a5c43" />
        </>}
        {step==="success" && (
          <div style={{ textAlign:"center",padding:"28px 0" }}>
            <div style={{ width:"56px",height:"56px",borderRadius:"50%",background:"#0d2e1e",border:"2px solid #22c984",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22c984" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
            </div>
            <div style={{ color:"#22c984",fontFamily:"'Barlow Condensed',sans-serif",fontSize:"22px",fontWeight:700 }}>TRANSFER APPROVED</div>
            <div style={{ color:"#64748b",fontSize:"13px",marginTop:"8px" }}>Updating inventory records...</div>
          </div>
        )}
      </ModalBox>
    </Overlay>
  );
}

// ── Bulk Transfer Modal ───────────────────────────────────────────────────────
function BulkTransferModal({ inventory, selected, onClose, onSubmit }) {
  const items = inventory.filter(i=>selected.has(i.id));
  const [targetWH, setTargetWH] = useState("");
  const [qtys, setQtys] = useState(()=>Object.fromEntries(items.map(i=>[i.id,""])));
  const [modes, setModes] = useState(()=>Object.fromEntries(items.map(i=>[i.id,"units"])));
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");

  const maxFor = item => ({ units:item.inventoryStock,pallets:item.totalPallets,cases:item.caseInventory }[modes[item.id]]);
  const unitsFor = item => {
    const q=parseInt(qtys[item.id])||0, m=modes[item.id];
    if(m==="units") return q;
    if(m==="pallets") return Math.round((q/item.totalPallets)*item.inventoryStock);
    return Math.round((q/item.caseInventory)*item.inventoryStock);
  };
  const validate = () => {
    if(!targetWH){setError("Select a destination warehouse.");return false;}
    for(const item of items){
      const q=parseInt(qtys[item.id]);
      if(!q||q<=0){setError(`Enter quantity for "${item.productName}".`);return false;}
      if(q>maxFor(item)){setError(`Exceeds max for "${item.productName}".`);return false;}
      if(item.warehouseId===targetWH){setError(`"${item.productName}" is already at destination.`);return false;}
    }
    return true;
  };
  const handleConfirm = () => {
    setStep("success");
    const wh=WAREHOUSES.find(w=>w.id===targetWH);
    setTimeout(()=>{ onSubmit(items.map(item=>({item,qty:parseInt(qtys[item.id]),mode:modes[item.id],unitsDeducted:unitsFor(item),targetWHId:targetWH,targetWHName:wh.name,notes}))); onClose(); },1400);
  };

  return (
    <Overlay>
      <ModalBox width="700px" maxH="90vh">
        <ModalHeader icon="⇉" color="#a78bfa" title="BULK TRANSFER" sub={`${items.length} items selected`} />
        {step==="form" && <>
          <Lbl>DESTINATION WAREHOUSE (ALL ITEMS)</Lbl>
          <select value={targetWH} onChange={e=>{setTargetWH(e.target.value);setError("");}} style={{ ...inputBase,marginBottom:"18px",cursor:"pointer",appearance:"none" }}>
            <option value="">Select destination warehouse...</option>
            {WAREHOUSES.map(w=><option key={w.id} value={w.id}>{w.name} ({w.id})</option>)}
          </select>
          <Lbl>SET QUANTITIES PER ITEM</Lbl>
          <div style={{ maxHeight:"320px",overflowY:"auto",marginBottom:"14px" }}>
            {items.map(item=>(
              <div key={item.id} style={{ background:"#161923",border:"1px solid #1e2433",borderRadius:"10px",padding:"14px",marginBottom:"10px" }}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:"10px" }}>
                  <div>
                    <div style={{ color:"#e2e8f0",fontSize:"13px",fontWeight:600 }}>{item.productName}</div>
                    <div style={{ color:"#4d9de0",fontSize:"11px",fontFamily:"'IBM Plex Mono',monospace" }}>{item.poNumber} · {item.warehouseName}</div>
                  </div>
                  <div style={{ textAlign:"right",color:"#4a5568",fontSize:"11px" }}>
                    <div>Stock: {item.inventoryStock}</div><div>Pallets: {item.totalPallets} · Cases: {item.caseInventory}</div>
                  </div>
                </div>
                <div style={{ display:"flex",gap:"8px",alignItems:"center" }}>
                  <div style={{ display:"flex",gap:"4px" }}>
                    {["units","pallets","cases"].map(m=>(
                      <button key={m} onClick={()=>{setModes(p=>({...p,[item.id]:m}));setQtys(p=>({...p,[item.id]:""}));}} style={{ padding:"4px 8px",background:modes[item.id]===m?"#1e3a5f":"transparent",border:`1px solid ${modes[item.id]===m?"#2a5a8f":"#2a2d3a"}`,borderRadius:"5px",color:modes[item.id]===m?"#4d9de0":"#4a5568",cursor:"pointer",fontSize:"10px",fontWeight:700 }}>{m.toUpperCase()}</button>
                    ))}
                  </div>
                  <input type="number" value={qtys[item.id]} min="1" max={maxFor(item)} placeholder={`Max ${maxFor(item)}`} onChange={e=>{setQtys(p=>({...p,[item.id]:e.target.value}));setError("");}} style={{ ...inputBase,flex:1,padding:"7px 10px",fontSize:"12px" }} />
                  {qtys[item.id]&&parseInt(qtys[item.id])>0&&<span style={{ color:"#4d9de0",fontSize:"11px",whiteSpace:"nowrap" }}>≈{unitsFor(item)} units</span>}
                </div>
              </div>
            ))}
          </div>
          <Lbl>NOTES (OPTIONAL)</Lbl>
          <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Bulk transfer reason or reference..." style={{ ...inputBase,resize:"vertical",minHeight:"52px",marginBottom:"16px",fontFamily:"inherit" }} />
          {error&&<ErrBox msg={error}/>}
          <BtnRow onCancel={onClose} onConfirm={()=>{if(validate()){setError("");setStep("approve");}}} confirmLabel="REVIEW BULK TRANSFER →" confirmColor="#a78bfa" confirmBg="#1a0d3d" confirmBorder="#2e1a5c" />
        </>}
        {step==="approve" && <>
          <div style={{ background:"#161923",border:"1px solid #2a2a4a",borderRadius:"10px",padding:"16px",marginBottom:"16px",maxHeight:"360px",overflowY:"auto" }}>
            <div style={{ color:"#a78bfa",fontSize:"11px",fontWeight:700,letterSpacing:"1.5px",marginBottom:"12px" }}>⚠ BULK APPROVAL — {items.length} ITEMS → {WAREHOUSES.find(w=>w.id===targetWH)?.name}</div>
            {items.map(item=>(
              <div key={item.id} style={{ borderBottom:"1px solid #1e2433",padding:"10px 0",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                <div>
                  <div style={{ color:"#94a3b8",fontSize:"13px",fontWeight:600 }}>{item.productName}</div>
                  <div style={{ color:"#4a5568",fontSize:"11px" }}>{item.warehouseName} → {WAREHOUSES.find(w=>w.id===targetWH)?.name}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ color:"#f0c040",fontSize:"13px",fontWeight:700 }}>{qtys[item.id]} {modes[item.id]}</div>
                  <div style={{ color:"#4a5568",fontSize:"11px" }}>≈{unitsFor(item)} units deducted</div>
                </div>
              </div>
            ))}
          </div>
          {error&&<ErrBox msg={error}/>}
          <BtnRow onCancel={()=>setStep("form")} cancelLabel="← BACK" onConfirm={handleConfirm} confirmLabel={`✓ APPROVE ALL ${items.length} ITEMS`} confirmColor="#a78bfa" confirmBg="#1a0d3d" confirmBorder="#2e1a5c" />
        </>}
        {step==="success" && (
          <div style={{ textAlign:"center",padding:"36px 0" }}>
            <div style={{ fontSize:"48px",marginBottom:"14px" }}>⇉</div>
            <div style={{ color:"#a78bfa",fontFamily:"'Barlow Condensed',sans-serif",fontSize:"22px",fontWeight:700 }}>BULK TRANSFER APPROVED</div>
            <div style={{ color:"#64748b",fontSize:"13px",marginTop:"8px" }}>Updating {items.length} inventory records...</div>
          </div>
        )}
      </ModalBox>
    </Overlay>
  );
}

// ── Receipt Modal ─────────────────────────────────────────────────────────────
function ReceiptModal({ log, onClose }) {
  const exportCSV = () => {
    const headers = ["Receipt ID","Timestamp","Product","PO Number","From","To","Qty","Mode","Units Deducted","Notes"];
    const rows = log.items.map(i=>[log.receiptId,log.timestamp,i.product,i.po,i.from,i.to,i.qty,i.mode,i.unitsDeducted,i.notes||""].map(v=>`"${v}"`).join(","));
    const csv=[headers.join(","),...rows].join("\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    a.download=`transfer-${log.receiptId}.csv`;
    a.click();
  };
  return (
    <Overlay>
      <ModalBox width="520px" maxH="90vh">
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"20px" }}>
          <ModalHeader icon="📋" color="#f0c040" title="TRANSFER RECEIPT" sub={log.receiptId} />
          <div style={{ display:"flex",gap:"8px",marginTop:"-4px" }}>
            <button onClick={exportCSV} style={{ padding:"7px 13px",background:"#161923",border:"1px solid #2a2d3a",borderRadius:"7px",color:"#94a3b8",cursor:"pointer",fontSize:"11px",fontWeight:700 }}>⬇ CSV</button>
            <button onClick={()=>window.print()} style={{ padding:"7px 13px",background:"#161923",border:"1px solid #2a2d3a",borderRadius:"7px",color:"#94a3b8",cursor:"pointer",fontSize:"11px",fontWeight:700 }}>🖨 PRINT</button>
          </div>
        </div>
        <div style={{ background:"#161923",border:"1px solid #1e2433",borderRadius:"10px",padding:"16px",marginBottom:"16px" }}>
          {[["Receipt ID",log.receiptId],["Date / Time",log.timestamp],["Total Line Items",log.items.length],["Status","APPROVED ✓"]].map(([l,v])=>(
            <div key={l} style={{ display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #1a1f2e" }}>
              <span style={{ color:"#4a5568",fontSize:"12px" }}>{l}</span>
              <span style={{ color:l==="Status"?"#22c984":"#94a3b8",fontSize:"12px",fontWeight:600,fontFamily:l==="Receipt ID"?"'IBM Plex Mono',monospace":"inherit" }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ maxHeight:"300px",overflowY:"auto",marginBottom:"16px" }}>
          {log.items.map((item,i)=>(
            <div key={i} style={{ background:"#0f1117",border:"1px solid #1a1f2e",borderRadius:"8px",padding:"12px",marginBottom:"8px" }}>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:"6px" }}>
                <span style={{ color:"#e2e8f0",fontSize:"13px",fontWeight:600 }}>{item.product}</span>
                <span style={{ color:"#4d9de0",fontSize:"12px",fontFamily:"'IBM Plex Mono',monospace" }}>{item.po}</span>
              </div>
              <div style={{ display:"flex",flexWrap:"wrap",gap:"12px",fontSize:"11px" }}>
                <span style={{ color:"#4a5568" }}>{item.from} <span style={{ color:"#64748b" }}>→</span> <span style={{ color:"#22c984" }}>{item.to}</span></span>
                <span style={{ color:"#f0c040",fontWeight:700 }}>{item.qty} {item.mode}</span>
                <span style={{ color:"#4a5568" }}>({item.unitsDeducted} units deducted)</span>
              </div>
              {item.notes&&<div style={{ color:"#4a5568",fontSize:"11px",marginTop:"5px",fontStyle:"italic" }}>"{item.notes}"</div>}
            </div>
          ))}
        </div>
        <button onClick={onClose} style={{ width:"100%",padding:"11px",background:"transparent",border:"1px solid #2a2d3a",borderRadius:"8px",color:"#64748b",cursor:"pointer",fontSize:"13px",fontWeight:600 }}>CLOSE</button>
      </ModalBox>
    </Overlay>
  );
}

// ── Add Item Modal ────────────────────────────────────────────────────────────
function AddItemModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ poNumber:"",productName:"",warehouseId:"WH-A",inventoryStock:"",inventoryCondition:"Good",totalPallets:"",caseInventory:"",returnInventory:"" });
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const handleAdd=()=>{
    if(!form.poNumber||!form.productName||!form.inventoryStock) return;
    const wh=WAREHOUSES.find(w=>w.id===form.warehouseId);
    onAdd({...form,warehouseName:wh.name,inventoryStock:parseInt(form.inventoryStock)||0,totalPallets:parseInt(form.totalPallets)||0,caseInventory:parseInt(form.caseInventory)||0,returnInventory:parseInt(form.returnInventory)||0});
    onClose();
  };
  return (
    <Overlay>
      <ModalBox width="520px">
        <ModalHeader icon="+" color="#22c984" title="ADD INVENTORY ITEM" sub="New stock entry" />
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"14px" }}>
          {[["poNumber","PO Number","text","PO-2024-XXX"],["productName","Product Name","text","Description"],["inventoryStock","Stock","number","0"],["totalPallets","Total Pallets","number","0"],["caseInventory","Case Inventory","number","0"],["returnInventory","Return Inventory","number","0"]].map(([key,label,type,ph])=>(
            <div key={key} style={key==="productName"?{gridColumn:"span 2"}:{}}>
              <Lbl>{label}</Lbl>
              <input type={type} placeholder={ph} value={form[key]} onChange={e=>set(key,e.target.value)} style={inputBase}/>
            </div>
          ))}
          <div><Lbl>Warehouse</Lbl>
            <select value={form.warehouseId} onChange={e=>set("warehouseId",e.target.value)} style={{ ...inputBase,cursor:"pointer",appearance:"none" }}>
              {WAREHOUSES.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div><Lbl>Condition</Lbl>
            <select value={form.inventoryCondition} onChange={e=>set("inventoryCondition",e.target.value)} style={{ ...inputBase,cursor:"pointer",appearance:"none" }}>
              {CONDITIONS.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div style={{ marginTop:"20px" }}>
          <BtnRow onCancel={onClose} onConfirm={handleAdd} confirmLabel="ADD TO INVENTORY" confirmColor="#22c984" confirmBg="#0d2e1e" confirmBorder="#1a5c43" />
        </div>
      </ModalBox>
    </Overlay>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function WarehouseApp() {
  const [inventory, setInventory] = useState(initialData);
  const [transferItem, setTransferItem] = useState(null);
  const [showBulk, setShowBulk] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [viewReceipt, setViewReceipt] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [transferLog, setTransferLog] = useState([]);
  const [search, setSearch] = useState("");
  const [filterWH, setFilterWH] = useState("ALL");
  const [filterCond, setFilterCond] = useState("ALL");
  const [sortKey, setSortKey] = useState("poNumber");
  const [sortDir, setSortDir] = useState("asc");

  const handleTransferSubmit = (transfers) => {
    setInventory(prev=>prev.map(item=>{
      const t=transfers.find(x=>x.item.id===item.id);
      return t?{...item,inventoryStock:Math.max(0,item.inventoryStock-t.unitsDeducted)}:item;
    }));
    setTransferLog(prev=>[{
      id:Date.now(), receiptId:genReceiptId(), timestamp:new Date().toLocaleString(),
      items:transfers.map(t=>({product:t.item.productName,po:t.item.poNumber,from:t.item.warehouseName,to:t.targetWHName,qty:t.qty,mode:t.mode,unitsDeducted:t.unitsDeducted,notes:t.notes||""}))
    },...prev]);
    setSelected(new Set());
  };

  const toggleSel=(id)=>setSelected(prev=>{const s=new Set(prev);s.has(id)?s.delete(id):s.add(id);return s;});
  const handleSort=(key)=>{if(sortKey===key)setSortDir(d=>d==="asc"?"desc":"asc");else{setSortKey(key);setSortDir("asc");}};

  const filtered=inventory.filter(i=>{
    const s=search.toLowerCase();
    return(i.productName.toLowerCase().includes(s)||i.poNumber.toLowerCase().includes(s)||i.warehouseName.toLowerCase().includes(s))&&
      (filterWH==="ALL"||i.warehouseId===filterWH)&&(filterCond==="ALL"||i.inventoryCondition===filterCond);
  }).sort((a,b)=>{
    let av=a[sortKey],bv=b[sortKey];
    if(typeof av==="string"){av=av.toLowerCase();bv=bv.toLowerCase();}
    return sortDir==="asc"?(av>bv?1:-1):(av<bv?1:-1);
  });

  const stats=[
    {label:"TOTAL STOCK",value:inventory.reduce((s,i)=>s+i.inventoryStock,0).toLocaleString(),unit:"units",color:"#4d9de0",bg:"#0d1e30"},
    {label:"TOTAL PALLETS",value:inventory.reduce((s,i)=>s+i.totalPallets,0).toLocaleString(),unit:"pallets",color:"#22c984",bg:"#0d2218"},
    {label:"CASE INVENTORY",value:inventory.reduce((s,i)=>s+i.caseInventory,0).toLocaleString(),unit:"cases",color:"#f0c040",bg:"#211e08"},
    {label:"RETURN INVENTORY",value:inventory.reduce((s,i)=>s+i.returnInventory,0).toLocaleString(),unit:"items",color:"#ff6b35",bg:"#201208"},
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap');
        *{margin:0;padding:0;box-sizing:border-box;}body{background:#080b10;}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        ::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-track{background:#0f1117}::-webkit-scrollbar-thumb{background:#2a2d3a;border-radius:3px}
        tr.dr:hover td{background:#12161f!important}.ths:hover{color:#e2e8f0!important;cursor:pointer}
        .tbtn:hover{background:#1e3a5f!important;border-color:#2a5a8f!important;color:#7ab8f5!important}
        input:focus,select:focus,textarea:focus{border-color:#3a4d6b!important}
        .bulk-bar{animation:fadeIn .25s ease}
      `}</style>
      <div style={{ minHeight:"100vh",background:"#080b10",fontFamily:"'Inter',sans-serif",color:"#e2e8f0" }}>
        {/* Header */}
        <div style={{ background:"#0a0d13",borderBottom:"1px solid #1a1f2e",padding:"0 32px" }}>
          <div style={{ maxWidth:"1700px",margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",height:"64px" }}>
            <div style={{ display:"flex",alignItems:"center",gap:"14px" }}>
              <div style={{ width:"36px",height:"36px",background:"linear-gradient(135deg,#1e3a5f,#0d2137)",border:"1px solid #2a4a6b",borderRadius:"8px",display:"flex",alignItems:"center",justifyContent:"center" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4d9de0" strokeWidth="1.5"><rect x="2" y="7" width="20" height="15" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="16"/><line x1="10" y1="14" x2="14" y2="14"/></svg>
              </div>
              <div>
                <div style={{ fontFamily:"'Barlow Condensed',sans-serif",fontSize:"20px",fontWeight:800,letterSpacing:"2px" }}>WAREHOUSE IMS</div>
                <div style={{ fontSize:"10px",color:"#4a5568",letterSpacing:"1.5px",marginTop:"-2px" }}>INVENTORY MANAGEMENT SYSTEM</div>
              </div>
            </div>
            <div style={{ display:"flex",alignItems:"center",gap:"8px" }}>
              <button onClick={()=>setShowLog(!showLog)} style={{ padding:"8px 14px",background:showLog?"#1e2d1e":"transparent",border:`1px solid ${showLog?"#2a4a2a":"#2a2d3a"}`,borderRadius:"8px",color:showLog?"#22c984":"#64748b",cursor:"pointer",fontSize:"12px",fontWeight:600,display:"flex",alignItems:"center",gap:"6px" }}>
                📋 LOG {transferLog.length>0&&<span style={{ background:"#22c984",color:"#0a1a10",borderRadius:"10px",padding:"1px 6px",fontSize:"10px",fontWeight:800 }}>{transferLog.length}</span>}
              </button>
              <button onClick={()=>setShowAdd(true)} style={{ padding:"8px 16px",background:"linear-gradient(135deg,#1e3d1e,#0d4a1e)",border:"1px solid #2a5c2a",borderRadius:"8px",color:"#22c984",cursor:"pointer",fontSize:"12px",fontWeight:700,display:"flex",alignItems:"center",gap:"6px" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>ADD ITEM
              </button>
            </div>
          </div>
        </div>

        <div style={{ maxWidth:"1700px",margin:"0 auto",padding:"28px 32px" }}>
          {/* Stats */}
          <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"16px",marginBottom:"24px" }}>
            {stats.map(s=>(
              <div key={s.label} style={{ background:s.bg,border:`1px solid ${s.color}22`,borderRadius:"12px",padding:"18px 20px" }}>
                <div style={{ color:"#4a5568",fontSize:"10px",fontWeight:700,letterSpacing:"1.5px",marginBottom:"8px" }}>{s.label}</div>
                <div style={{ fontFamily:"'Barlow Condensed',sans-serif",fontSize:"32px",fontWeight:800,color:s.color,lineHeight:1 }}>{s.value}</div>
                <div style={{ color:"#4a5568",fontSize:"11px",marginTop:"4px" }}>{s.unit}</div>
              </div>
            ))}
          </div>

          {/* Bulk bar */}
          {selected.size>0&&(
            <div className="bulk-bar" style={{ background:"#1a0d3d",border:"1px solid #2e1a5c",borderRadius:"10px",padding:"13px 18px",marginBottom:"16px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px" }}>
              <div style={{ display:"flex",alignItems:"center",gap:"10px" }}>
                <span style={{ color:"#a78bfa",fontFamily:"'Barlow Condensed',sans-serif",fontSize:"17px",fontWeight:700 }}>{selected.size} ITEM{selected.size>1?"S":""} SELECTED</span>
                <span style={{ color:"#4a5568",fontSize:"12px" }}>Ready for bulk transfer</span>
              </div>
              <div style={{ display:"flex",gap:"8px" }}>
                <button onClick={()=>setSelected(new Set())} style={{ padding:"7px 14px",background:"transparent",border:"1px solid #2e1a5c",borderRadius:"7px",color:"#64748b",cursor:"pointer",fontSize:"12px",fontWeight:600 }}>CLEAR</button>
                <button onClick={()=>setShowBulk(true)} style={{ padding:"7px 18px",background:"#2e1a5c",border:"1px solid #4e2a8c",borderRadius:"7px",color:"#a78bfa",cursor:"pointer",fontSize:"12px",fontWeight:700,display:"flex",alignItems:"center",gap:"7px" }}>
                  ⇉ BULK TRANSFER {selected.size} ITEMS
                </button>
              </div>
            </div>
          )}

          {/* Filters */}
          <div style={{ display:"flex",gap:"12px",marginBottom:"18px",flexWrap:"wrap" }}>
            <div style={{ position:"relative",flex:1,minWidth:"200px" }}>
              <svg style={{ position:"absolute",left:"12px",top:"50%",transform:"translateY(-50%)" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a5568" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search product, PO, warehouse..." style={{ width:"100%",background:"#0f1117",border:"1px solid #2a2d3a",borderRadius:"8px",color:"#e2e8f0",padding:"9px 12px 9px 36px",fontSize:"13px",outline:"none" }}/>
            </div>
            <select value={filterWH} onChange={e=>setFilterWH(e.target.value)} style={{ background:"#0f1117",border:"1px solid #2a2d3a",borderRadius:"8px",color:"#94a3b8",padding:"9px 14px",fontSize:"13px",outline:"none",cursor:"pointer" }}>
              <option value="ALL">All Warehouses</option>
              {WAREHOUSES.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <select value={filterCond} onChange={e=>setFilterCond(e.target.value)} style={{ background:"#0f1117",border:"1px solid #2a2d3a",borderRadius:"8px",color:"#94a3b8",padding:"9px 14px",fontSize:"13px",outline:"none",cursor:"pointer" }}>
              <option value="ALL">All Conditions</option>
              {CONDITIONS.map(c=><option key={c}>{c}</option>)}
            </select>
            <div style={{ display:"flex",alignItems:"center",color:"#4a5568",fontSize:"12px",padding:"0 4px" }}>{filtered.length} of {inventory.length} items</div>
          </div>

          {/* Table */}
          <div style={{ background:"#0a0d13",border:"1px solid #1a1f2e",borderRadius:"12px",overflow:"hidden" }}>
            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%",borderCollapse:"collapse",minWidth:"1080px" }}>
                <thead>
                  <tr style={{ borderBottom:"1px solid #1a1f2e" }}>
                    <th style={{ padding:"13px 16px",width:"44px" }}>
                      <input type="checkbox" checked={selected.size===filtered.length&&filtered.length>0} onChange={()=>setSelected(prev=>prev.size===filtered.length?new Set():new Set(filtered.map(i=>i.id)))} style={{ cursor:"pointer",accentColor:"#a78bfa" }}/>
                    </th>
                    {[["poNumber","PO NUMBER"],["productName","PRODUCT NAME"],["warehouseName","WAREHOUSE"],["inventoryStock","STOCK"],["inventoryCondition","CONDITION"],["totalPallets","PALLETS"],["caseInventory","CASES"],["returnInventory","RETURNS"],[null,"TRANSFER"]].map(([key,label])=>(
                      <th key={label} className={key?"ths":""} onClick={()=>key&&handleSort(key)} style={{ padding:"13px 16px",textAlign:"left",color:sortKey===key?"#94a3b8":"#4a5568",fontSize:"10px",fontWeight:700,letterSpacing:"1.5px",background:"#0a0d13",whiteSpace:"nowrap",userSelect:"none" }}>
                        {label}{key&&sortKey===key&&<span style={{ marginLeft:"4px" }}>{sortDir==="asc"?"↑":"↓"}</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length===0?(
                    <tr><td colSpan={10} style={{ padding:"48px",textAlign:"center",color:"#4a5568",fontSize:"14px" }}>No inventory items found</td></tr>
                  ):filtered.map((item,idx)=>{
                    const cond=conditionColors[item.inventoryCondition]||conditionColors.Good;
                    const isSel=selected.has(item.id);
                    return(
                      <tr key={item.id} className="dr" style={{ borderBottom:"1px solid #12161f",background:isSel?"#150d2a":"transparent",animation:`fadeIn 0.3s ease ${idx*0.03}s both` }}>
                        <td style={{ padding:"13px 16px" }}>
                          <input type="checkbox" checked={isSel} onChange={()=>toggleSel(item.id)} style={{ cursor:"pointer",accentColor:"#a78bfa" }}/>
                        </td>
                        <td style={{ padding:"13px 16px" }}><span style={{ fontFamily:"'IBM Plex Mono',monospace",fontSize:"12px",color:"#4d9de0",fontWeight:500 }}>{item.poNumber}</span></td>
                        <td style={{ padding:"13px 16px",color:"#e2e8f0",fontSize:"13px",fontWeight:500 }}>{item.productName}</td>
                        <td style={{ padding:"13px 16px" }}>
                          <div style={{ display:"flex",alignItems:"center",gap:"7px" }}>
                            <div style={{ width:"6px",height:"6px",borderRadius:"50%",background:"#4d9de0",boxShadow:"0 0 6px #4d9de0" }}></div>
                            <span style={{ color:"#94a3b8",fontSize:"13px" }}>{item.warehouseName}</span>
                          </div>
                        </td>
                        <td style={{ padding:"13px 16px" }}>
                          <span style={{ fontFamily:"'Barlow Condensed',sans-serif",fontSize:"20px",fontWeight:700,color:item.inventoryStock<50?"#ff6b35":item.inventoryStock<100?"#f0c040":"#e2e8f0" }}>{item.inventoryStock.toLocaleString()}</span>
                        </td>
                        <td style={{ padding:"13px 16px" }}>
                          <span style={{ background:cond.bg,color:cond.text,border:`1px solid ${cond.border}`,borderRadius:"6px",padding:"3px 10px",fontSize:"11px",fontWeight:700,letterSpacing:"0.5px" }}>{item.inventoryCondition}</span>
                        </td>
                        <td style={{ padding:"13px 16px",color:"#64748b",fontSize:"13px",fontFamily:"'IBM Plex Mono',monospace" }}>{item.totalPallets}</td>
                        <td style={{ padding:"13px 16px",color:"#64748b",fontSize:"13px",fontFamily:"'IBM Plex Mono',monospace" }}>{item.caseInventory.toLocaleString()}</td>
                        <td style={{ padding:"13px 16px",color:item.returnInventory>10?"#ff6b35":"#64748b",fontSize:"13px",fontFamily:"'IBM Plex Mono',monospace" }}>{item.returnInventory}</td>
                        <td style={{ padding:"13px 16px" }}>
                          <button className="tbtn" onClick={()=>setTransferItem(item)} style={{ background:"#0d1e30",border:"1px solid #1e3a5f",borderRadius:"7px",color:"#4d9de0",cursor:"pointer",padding:"7px 14px",fontSize:"11px",fontWeight:700,letterSpacing:"0.5px",display:"flex",alignItems:"center",gap:"6px",transition:"all 0.15s",whiteSpace:"nowrap" }}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>TRANSFER
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Transfer Log */}
          {showLog&&(
            <div style={{ marginTop:"20px",background:"#0a0d13",border:"1px solid #1a1f2e",borderRadius:"12px",overflow:"hidden",animation:"fadeIn 0.2s ease" }}>
              <div style={{ padding:"16px 20px",borderBottom:"1px solid #1a1f2e",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                <div style={{ fontFamily:"'Barlow Condensed',sans-serif",fontSize:"16px",fontWeight:700,letterSpacing:"1px",color:"#94a3b8" }}>TRANSFER LOG</div>
                <div style={{ color:"#4a5568",fontSize:"12px" }}>{transferLog.length} transfers · {transferLog.reduce((s,l)=>s+l.items.length,0)} items total</div>
              </div>
              {transferLog.length===0?(
                <div style={{ padding:"32px",textAlign:"center",color:"#4a5568",fontSize:"13px" }}>No transfers recorded yet</div>
              ):transferLog.map(log=>(
                <div key={log.id} style={{ borderBottom:"1px solid #12161f",padding:"14px 20px" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"10px",flexWrap:"wrap",gap:"8px" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap" }}>
                      <span style={{ fontFamily:"'IBM Plex Mono',monospace",fontSize:"12px",color:"#f0c040",fontWeight:600 }}>{log.receiptId}</span>
                      <span style={{ color:"#4a5568",fontSize:"11px" }}>{log.timestamp}</span>
                      <span style={{ background:"#0d2218",color:"#22c984",border:"1px solid #1a5c43",borderRadius:"5px",padding:"2px 8px",fontSize:"10px",fontWeight:700 }}>APPROVED</span>
                    </div>
                    <button onClick={()=>setViewReceipt(log)} style={{ padding:"5px 12px",background:"#161923",border:"1px solid #2a2d3a",borderRadius:"6px",color:"#94a3b8",cursor:"pointer",fontSize:"11px",fontWeight:600 }}>VIEW RECEIPT</button>
                  </div>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:"6px" }}>
                    {log.items.map((item,i)=>(
                      <div key={i} style={{ background:"#161923",border:"1px solid #1e2433",borderRadius:"6px",padding:"4px 10px",fontSize:"11px" }}>
                        <span style={{ color:"#94a3b8" }}>{item.product}</span>
                        <span style={{ color:"#4a5568",margin:"0 5px" }}>·</span>
                        <span style={{ color:"#f0c040",fontWeight:700 }}>{item.qty} {item.mode}</span>
                        <span style={{ color:"#4a5568",margin:"0 5px" }}>→</span>
                        <span style={{ color:"#22c984" }}>{item.to}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {transferItem&&<TransferModal item={transferItem} onClose={()=>setTransferItem(null)} onSubmit={handleTransferSubmit}/>}
      {showBulk&&<BulkTransferModal inventory={inventory} selected={selected} onClose={()=>setShowBulk(false)} onSubmit={handleTransferSubmit}/>}
      {showAdd&&<AddItemModal onClose={()=>setShowAdd(false)} onAdd={item=>setInventory(prev=>[...prev,{...item,id:Date.now()}])}/>}
      {viewReceipt&&<ReceiptModal log={viewReceipt} onClose={()=>setViewReceipt(null)}/>}
    </>
  );
}
