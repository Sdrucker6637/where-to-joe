import { redirect } from "next/navigation";

/** The wishlist used to live at /saved; keep old links working. */
export default function SavedRedirect() {
  redirect("/wishlist");
}
