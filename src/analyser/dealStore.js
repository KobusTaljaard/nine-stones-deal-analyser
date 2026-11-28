// Saving and loading new-model deals in the Supabase `deals` table.
import { supabase } from "../lib/supabaseClient.js";
import { defaultDeal, normaliseDeal } from "./model/index.js";

export async function createDeal() {
  const { data, error } = await supabase.from("deals")
    .insert({ client_name: "", property_address: "", inputs: defaultDeal() })
    .select("id").single();
  if (error) throw error;
  return data.id;
}

export async function loadDeal(id) {
  const { data, error } = await supabase.from("deals")
    .select("id, deal_number, client_name, inputs").eq("id", id).single();
  if (error) throw error;
  return { id: data.id, dealNumber: data.deal_number, deal: normaliseDeal(data.inputs) };
}

export async function saveDeal(id, deal) {
  const { error } = await supabase.from("deals").update({
    property_address: deal.address || "",
    inputs: deal,
    updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) throw error;
}

export async function deleteDeal(id) {
  const { error } = await supabase.from("deals").delete().eq("id", id);
  if (error) throw error;
}
