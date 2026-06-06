# Bill of Lading — Mismatch (Rejection Demo)

Use for: Demo showing oracle rejecting a mismatched document

Fields that DO NOT match the purchase order:
- Shipment ID: SHB-2026-CO-04513 (different!)
- Shipper: Generic Shenzhen Exports Ltd (different company!)
- Consignee: Carlos Rodriguez (different name!)
- Quantity: 500 units (only half!)
- Declared Value: USD 2,200 (different!)
- Description: Electronic components (vague, not matching)

Expected result: Oracle returns verified:false, recommendation:REJECT
