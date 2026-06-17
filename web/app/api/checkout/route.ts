import { NextResponse } from "next/server";
// @ts-expect-error - midtrans-client lacks typescript definitions
import Midtrans from "midtrans-client";

// Initialize Snap API client
const snap = new Midtrans.Snap({
  isProduction: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.startsWith("SB-") ? false : true,
  serverKey: process.env.MIDTRANS_SERVER_KEY || "",
  clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "",
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Create transaction details
    const parameters = {
      transaction_details: {
        order_id: `TANIGA-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        gross_amount: body.totalAmount, // Total price from frontend
      },
      customer_details: {
        first_name: body.customerName,
        phone: body.customerPhone,
      },
      item_details: body.items,
      enabled_payments: ["qris", "gopay", "shopeepay", "other_qris", "bank_transfer", "bca_va", "bni_va", "bri_va", "echannel", "permata_va"],
    };

    // Request transaction token from Midtrans
    const transaction = await snap.createTransaction(parameters);
    
    return NextResponse.json({ token: transaction.token });
  } catch (error: any) {
    console.error("Midtrans Checkout Error:", error);
    return NextResponse.json({ error: "Gagal membuat transaksi" }, { status: 500 });
  }
}
