import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { ApiError, customersApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";
import type { CustomerSummary, UserRole } from "@/types/parking";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";

export const CustomerManagement = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CustomerSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerSummary | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("customer");
  const [phone, setPhone] = useState("");
  const [departmentOrCourse, setDepartmentOrCourse] = useState("");
  const [address, setAddress] = useState("");
  const [resetPassword, setResetPassword] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: () => customersApi.list(),
  });

  const filtered = useMemo(() => {
    const list = data?.customers ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (u) =>
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.departmentOrCourse.toLowerCase().includes(term) ||
        u.role.toLowerCase().includes(term)
    );
  }, [data, search]);

  const openCreate = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("customer");
    setPhone("");
    setDepartmentOrCourse("");
    setAddress("");
    setCreateOpen(true);
  };

  const openEdit = (c: CustomerSummary) => {
    setEditTarget(c);
    setFullName(c.fullName);
    setRole(c.role);
    setPhone(c.phone);
    setDepartmentOrCourse(c.departmentOrCourse);
    setAddress(c.address);
    setResetPassword("");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await customersApi.create({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        phone: phone.trim(),
        departmentOrCourse: departmentOrCourse.trim(),
        address: address.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      setCreateOpen(false);
      toast({ title: "Account created", description: `${fullName} added.` });
    } catch (err) {
      toast({
        title: "Create failed",
        description: err instanceof ApiError ? err.message : "Could not create user.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setIsSaving(true);
    try {
      await customersApi.update({
        id: editTarget.id,
        fullName: fullName.trim(),
        role,
        phone: phone.trim(),
        departmentOrCourse: departmentOrCourse.trim(),
        address: address.trim(),
        newPassword: resetPassword.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      setEditTarget(null);
      toast({ title: "Account updated", description: `${fullName} saved.` });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof ApiError ? err.message : "Could not update account.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await customersApi.remove(deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast({ title: "Account deleted", description: `${deleteTarget.fullName} removed.` });
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof ApiError ? err.message : "Could not delete account.",
        variant: "destructive",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle>Campus Users &amp; Customer Directory</CardTitle>
          <CardDescription>
            Create, edit roles, inspect vehicle counts &amp; cumulative ₱ spend, or remove accounts
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="cust-search" className="sr-only">
            Search users
          </Label>
          <Input
            id="cust-search"
            placeholder="Search name, email, course..."
            className="w-56"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            Add User
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Loading directory...</p>
        ) : (
          <div className="rounded-lg border border-border overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Course / Office</th>
                  <th className="py-3 px-3 text-right">Vehicles</th>
                  <th className="py-3 px-3 text-right">Total Paid</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar fullName={c.fullName} avatarUrl={c.avatarUrl} size="sm" />
                        <div>
                          <div className="font-semibold text-foreground">{c.fullName}</div>
                          <div className="text-xs text-muted-foreground">{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <Badge variant={c.role === "admin" ? "default" : "outline"} className="capitalize">
                        {c.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-xs text-muted-foreground">
                      {c.departmentOrCourse || "—"}
                    </td>
                    <td className="py-3 px-3 text-right font-data">{c.vehicleCount}</td>
                    <td className="py-3 px-3 text-right font-data font-semibold">
                      {formatPeso(c.totalSpent)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit ${c.fullName}`}
                          onClick={() => openEdit(c)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${c.fullName}`}
                          onClick={() => setDeleteTarget(c)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {/* Create User Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Campus Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="cu-name">Full Name</Label>
              <Input id="cu-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cu-email">Email</Label>
                <Input id="cu-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cu-role">Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                  <SelectTrigger id="cu-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Customer / Student</SelectItem>
                    <SelectItem value="attendant">Gate Attendant</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="cu-pw">Initial Password (min. 8 chars)</Label>
              <Input id="cu-pw" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cu-phone">Phone</Label>
                <Input id="cu-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cu-dept">Course / Department</Label>
                <Input id="cu-dept" value={departmentOrCourse} onChange={(e) => setDepartmentOrCourse(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>{isSaving ? "Creating..." : "Create Account"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Account — {editTarget?.email}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="eu-name">Full Name</Label>
                <Input id="eu-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="eu-role">Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                  <SelectTrigger id="eu-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Customer / Student</SelectItem>
                    <SelectItem value="attendant">Gate Attendant</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="eu-phone">Phone</Label>
                <Input id="eu-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="eu-dept">Course / Department</Label>
                <Input id="eu-dept" value={departmentOrCourse} onChange={(e) => setDepartmentOrCourse(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="eu-addr">Address</Label>
              <Input id="eu-addr" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="eu-reset-pw">Admin Password Reset (optional, min. 8 chars)</Label>
              <Input
                id="eu-reset-pw"
                type="password"
                minLength={8}
                placeholder="Leave blank to keep existing password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />}
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account for {deleteTarget?.fullName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the user account. Historical parking receipts remain preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete Account</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
