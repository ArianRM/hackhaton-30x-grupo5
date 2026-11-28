import { redirect } from "next/navigation";

// "Clientes" and "Mi cartera" are now one section, "Mis clientes", at the home page.
export default function Clientes() {
  redirect("/");
}
