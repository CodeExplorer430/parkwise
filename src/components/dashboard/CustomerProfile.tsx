import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { ChangePasswordCard } from "@/components/dashboard/ChangePasswordCard";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ApiError, authApi } from "@/lib/api";
import { processAvatarFile } from "@/lib/avatar";
import { playAlert, playCheckIn } from "@/lib/sound";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";

export const CustomerProfile = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [departmentOrCourse, setDepartmentOrCourse] = useState("");
  const [address, setAddress] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setDepartmentOrCourse(user.departmentOrCourse);
      setAddress(user.address);
    }
  }, [user]);

  const handleAvatarSelected = async (file?: File | null) => {
    if (!file || !user) return;
    setIsUploadingAvatar(true);
    try {
      const compressedDataUrl = await processAvatarFile(file, 256);
      const res = await authApi.updateProfile({
        fullName: fullName.trim() || user.fullName,
        phone: phone.trim(),
        departmentOrCourse: departmentOrCourse.trim(),
        address: address.trim(),
        avatarUrl: compressedDataUrl,
      });
      setUser(res.user);
      playCheckIn();
      toast({
        title: "Profile photo updated",
        description: "Synced across your sidebar, profile, and Digital BCP Parking Pass.",
      });
    } catch (error) {
      playAlert();
      toast({
        title: "Photo upload failed",
        description:
          error instanceof ApiError || error instanceof Error
            ? error.message
            : "Could not process image.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setIsUploadingAvatar(true);
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim() || user.fullName,
        phone: phone.trim(),
        departmentOrCourse: departmentOrCourse.trim(),
        address: address.trim(),
        avatarUrl: null,
      });
      setUser(res.user);
      toast({ title: "Profile photo removed", description: "Reverted to campus initials." });
    } catch (error) {
      toast({
        title: "Remove failed",
        description: error instanceof ApiError ? error.message : "Could not remove photo.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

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
      playCheckIn();
      toast({ title: "Profile saved", description: "Your campus profile has been updated." });
    } catch (error) {
      playAlert();
      toast({
        title: "Update failed",
        description: error instanceof ApiError ? error.message : "Could not save profile.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) return;
    setIsDeleting(true);
    try {
      await authApi.deleteAccount(deletePassword);
      setUser(null);
      toast({ title: "Account deleted", description: "Your profile has been permanently removed." });
      navigate("/");
    } catch (error) {
      toast({
        title: "Deletion failed",
        description: error instanceof ApiError ? error.message : "Incorrect password confirmation.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeletePassword("");
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-5">
      <Card className="max-w-2xl border border-border bg-card">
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
            onClick={() => (isEditing ? void handleSave() : setIsEditing(true))}
          >
            {isSaving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />}
            {isSaving ? "Saving..." : isEditing ? "Save Profile" : "Edit Profile"}
          </Button>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Profile Photo Upload Section */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-border bg-muted/30">
            <UserAvatar fullName={user.fullName} avatarUrl={user.avatarUrl} size="xl" />
            <div className="space-y-2 flex-1 min-w-0">
              <div>
                <div className="text-sm font-semibold text-foreground">Campus ID Profile Photo</div>
                <p className="text-xs text-muted-foreground">
                  Auto-cropped to 256×256 square. Appears in your sidebar and Digital BCP Parking Pass.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => void handleAvatarSelected(e.target.files?.[0])}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={(e) => void handleAvatarSelected(e.target.files?.[0])}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isUploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  )}
                  Upload Photo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isUploadingAvatar}
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Take Photo
                </Button>
                {user.avatarUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isUploadingAvatar}
                    onClick={() => void handleRemoveAvatar()}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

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

          {user.role === "customer" && (
            <div className="pt-4 mt-4 border-t border-border flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-destructive">Delete Account</div>
                <p className="text-xs text-muted-foreground">
                  Permanently remove your profile under RA 10173 data subject rights.
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="destructive" size="sm">
                    Delete Account
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirm permanent account deletion</AlertDialogTitle>
                    <AlertDialogDescription>
                      Enter your current password to permanently delete your ParkWise account.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="py-2 space-y-1.5">
                    <Label htmlFor="delete-account-pw">Current Password</Label>
                    <Input
                      id="delete-account-pw"
                      type="password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      disabled={!deletePassword || isDeleting}
                      onClick={() => void handleDeleteAccount()}
                    >
                      {isDeleting ? "Deleting..." : "Permanently Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </CardContent>
      </Card>

      <ChangePasswordCard />
    </div>
  );
};
