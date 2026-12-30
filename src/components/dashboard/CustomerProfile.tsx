import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ApiError, authApi } from "@/lib/api";

export const CustomerProfile = () => {
  const { user, setUser } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [departmentOrCourse, setDepartmentOrCourse] = useState("");
  const [address, setAddress] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setDepartmentOrCourse(user.departmentOrCourse);
      setAddress(user.address);
    }
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        departmentOrCourse: departmentOrCourse.trim(),
        address: address.trim(),
      });
      setUser(res.user);
      setIsEditing(false);
      toast({
        title: "Profile saved",
        description: "Your campus profile has been updated.",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof ApiError ? error.message : "Could not save profile.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Card className="max-w-2xl border-slate-200 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            Campus Profile
            <Badge variant="outline" className="capitalize">
              {user.role}
            </Badge>
          </CardTitle>
          <CardDescription>
            Signed in as {user.email} (@{user.username})
          </CardDescription>
        </div>
        <Button
          variant={isEditing ? "default" : "outline"}
          disabled={isSaving}
          className={isEditing ? "bg-blue-800 hover:bg-blue-900" : ""}
          onClick={() => (isEditing ? void handleSave() : setIsEditing(true))}
        >
          {isSaving ? "Saving..." : isEditing ? "Save Profile" : "Edit Profile"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="profile-name">Full Name</Label>
          <Input
            id="profile-name"
            value={fullName}
            disabled={!isEditing}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Mobile Number</Label>
            <Input
              id="profile-phone"
              value={phone}
              disabled={!isEditing}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-dept">Course / Department</Label>
            <Input
              id="profile-dept"
              value={departmentOrCourse}
              disabled={!isEditing}
              onChange={(e) => setDepartmentOrCourse(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-address">Address</Label>
          <Input
            id="profile-address"
            value={address}
            disabled={!isEditing}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>
      </CardContent>
    </Card>
  );
};
