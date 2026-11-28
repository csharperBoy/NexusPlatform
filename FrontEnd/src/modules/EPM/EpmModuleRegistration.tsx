import { lazy, useEffect } from "react";
import { usePlugin } from "@/modules/DashboardCore";

export const EpmModuleRegistration = () => {
  const { registerWidget } = usePlugin();

  useEffect(() => {
    // registerWidget({
    //   id: "Epm-kill-switch",
    //   area: "widgets",
    //   priority: 10,
    //   component: EpmKillSwitchWidget,
    //   title: "Kill Switch",
    //   permissions: ["Epm.dashboard"],
    // });
    
  }, [registerWidget]);

  return null;
};