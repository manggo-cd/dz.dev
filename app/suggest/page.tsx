import { redirect } from "next/navigation";
export default function Suggest() {
  redirect("/music?recommend=1");
}
