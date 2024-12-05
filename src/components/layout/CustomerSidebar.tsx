import {
  Car,
  Clock,
  CreditCard,
  History,
  ParkingCircle,
  Settings,
  User,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { useNavigate, useLocation } from "react-router-dom";

const menuItems = [
  {
    title: "Profile",
    icon: User,
    path: "/dashboard/profile",
  },
  {
    title: "My Vehicles",
    icon: Car,
    path: "/dashboard/vehicles",
  },
  {
    title: "Parking Status",
    icon: ParkingCircle,
    path: "/dashboard/parking",
  },
  {
    title: "Parking History",
    icon: History,
    path: "/dashboard/history",
  },
  {
    title: "Duration",
    icon: Clock,
    path: "/dashboard/duration",
  },
  {
    title: "Payments",
    icon: CreditCard,
    path: "/dashboard/payments",
  },
  {
    title: "Settings",
    icon: Settings,
    path: "/dashboard/settings",
  },
];

export function CustomerSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full">
        <Sidebar className="hidden md:block">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Customer Dashboard</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        onClick={() => navigate(item.path)}
                        className={location.pathname === item.path ? "bg-accent" : ""}
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      </div>
    </SidebarProvider>
  );
}