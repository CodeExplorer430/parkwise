import {
  BarChart3,
  Users,
  Car,
  Clock,
  Settings,
  Bell,
  ParkingCircle,
  CreditCard,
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
    title: "Analytics",
    icon: BarChart3,
    path: "/admin",
  },
  {
    title: "Customer Management",
    icon: Users,
    path: "/admin/customers",
  },
  {
    title: "Vehicle Management",
    icon: Car,
    path: "/admin/vehicles",
  },
  {
    title: "Duration Management",
    icon: Clock,
    path: "/admin/duration",
  },
  {
    title: "Parking Management",
    icon: ParkingCircle,
    path: "/admin/parking",
  },
  {
    title: "Fee Management",
    icon: CreditCard,
    path: "/admin/fees",
  },
  {
    title: "Notifications",
    icon: Bell,
    path: "/admin/notifications",
  },
  {
    title: "Settings",
    icon: Settings,
    path: "/admin/settings",
  },
];

export function AdminSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full">
        <Sidebar className="hidden md:block">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Admin Dashboard</SidebarGroupLabel>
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