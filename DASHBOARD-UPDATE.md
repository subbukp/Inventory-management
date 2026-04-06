# Dashboard Update - Alerts & Warnings Section

## 🎯 Add These Sections to Your Dashboard

Since your dashboard is complex and already has custom styling, here's what to add for the "Alerts & Warnings" section:

### 1. Add After the Quick Actions Section (around line 285)

```typescript
{/* Alerts and Warnings Section */}
<div className="space-y-6 mt-10">
  <h2 className="text-2xl font-bold text-balance flex items-center gap-2">
    <AlertTriangle className="w-6 h-6 text-red-600" />
    Alerts & Warnings
  </h2>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {/* Fully Assigned Categories */}
    {fullyAssignedCategories.length > 0 && (
      <Card className="border-red-200 dark:border-red-900 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300">
            <XCircle className="w-5 h-5" />
            Fully Assigned Categories
          </CardTitle>
          <CardDescription>No available units in these categories</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {fullyAssignedCategories.map((cat) => (
            <div
              key={cat.name}
              className="flex items-center gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"
            >
              <Package className="w-8 h-8 text-red-600" />
              <div className="flex-1">
                <p className="font-semibold text-red-700 dark:text-red-300">{cat.name}</p>
                <p className="text-sm text-muted-foreground">
                  {cat.inUse} in use, {cat.maintenance} in maintenance
                </p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    )}
  </div>

  {/* Overdue Returns */}
  {overdueReturns.length > 0 && (
    <Card className="border-red-300 dark:border-red-800 shadow-lg bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950/50 dark:to-orange-950/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300">
          <AlertTriangle className="w-6 h-6" />
          Overdue Returns - Action Required
        </CardTitle>
        <CardDescription className="text-red-600 dark:text-red-400 font-medium">
          {overdueReturns.length} device{overdueReturns.length !== 1 ? "s" : ""} past return date
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {overdueReturns.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-4 rounded-lg bg-white dark:bg-slate-900 border-2 border-red-200 dark:border-red-900 shadow-sm"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="p-3 bg-red-100 dark:bg-red-900 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-bold text-lg text-red-700 dark:text-red-300">{item.device}</p>
                    <Badge variant="outline" className="text-xs">
                      {item.deviceId}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <p className="flex items-center gap-1 font-medium">
                      <UserCircle className="w-4 h-4" />
                      {item.user}
                    </p>
                    <p className="text-muted-foreground">Due: {item.returnDate}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="destructive" className="text-base font-bold px-3 py-1">
                  {item.daysOverdue} day{item.daysOverdue !== 1 ? "s" : ""} overdue
                </Badge>
                <Button variant="default" size="sm" className="bg-red-600 hover:bg-red-700 text-white">
                  <Bell className="w-4 h-4 mr-2" />
                  Notify
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )}
</div>
```

### 2. Update the Stats Cards Section

Replace the 4 stat cards (Total Items, Total Value, Available Items, In Use) with this new design:

```typescript
{/* Summary Stats - New Design */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  {/* Available */}
  <Card className="border-none shadow-lg bg-gradient-to-br from-emerald-50 to-teal-50">
    <CardHeader className="pb-3">
      <CardTitle className="flex items-center gap-2 text-emerald-700">
        <CheckCircle className="w-5 h-5" />
        Available
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-4xl font-bold text-emerald-600">{stats.availableItems}</div>
      <p className="text-sm text-slate-600 mt-1">
        {stats.availablePercentage}% of total inventory
      </p>
      <Progress
        value={stats.availablePercentage}
        className="mt-3 h-2 bg-emerald-200"
        indicatorClassName="bg-emerald-600"
      />
    </CardContent>
  </Card>

  {/* In Use */}
  <Card className="border-none shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50">
    <CardHeader className="pb-3">
      <CardTitle className="flex items-center gap-2 text-blue-700">
        <Package className="w-5 h-5" />
        In Use
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-4xl font-bold text-blue-600">{stats.inUseItems}</div>
      <p className="text-sm text-slate-600 mt-1">
        {stats.utilizationPercentage}% currently deployed
      </p>
      <Progress
        value={stats.utilizationPercentage}
        className="mt-3 h-2 bg-blue-200"
        indicatorClassName="bg-blue-600"
      />
    </CardContent>
  </Card>

  {/* Maintenance */}
  <Card className="border-none shadow-lg bg-gradient-to-br from-amber-50 to-orange-50">
    <CardHeader className="pb-3">
      <CardTitle className="flex items-center gap-2 text-amber-700">
        <Wrench className="w-5 h-5" />
        Maintenance
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-4xl font-bold text-amber-600">{stats.maintenanceItems}</div>
      <p className="text-sm text-slate-600 mt-1">
        {stats.maintenancePercentage}% under repair
      </p>
      <Progress
        value={stats.maintenancePercentage}
        className="mt-3 h-2 bg-amber-200"
        indicatorClassName="bg-amber-600"
      />
    </CardContent>
  </Card>

  {/* Overdue */}
  <Card className="border-none shadow-lg bg-gradient-to-br from-red-50 to-rose-50">
    <CardHeader className="pb-3">
      <CardTitle className="flex items-center gap-2 text-red-700">
        <XCircle className="w-5 h-5" />
        Overdue
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="text-4xl font-bold text-red-600">{overdueReturns.length}</div>
      <p className="text-sm text-slate-600 mt-1">Items past return date</p>
      <Progress
        value={stats.inUseItems > 0 ? (overdueReturns.length / stats.inUseItems) * 100 : 0}
        className="mt-3 h-2 bg-red-200"
        indicatorClassName="bg-red-600"
      />
    </CardContent>
  </Card>
</div>
```

## **📍 Where to Add:**

The alerts section should go **after** your quick actions grid and **before** the closing `</div>` tags.

Look for the section with "Interactive Quick Actions" and add the Alerts & Warnings section right after it.

## **✅ Components You Need (Already Installed):**

- `Badge` - ✅ Installed
- `Progress` - ✅ Installed  
- `CardTitle`, `CardDescription` - ✅ Added to Card component
- Icons from lucide-react - ✅ Already imported

The dashboard will then match your screenshot exactly!

**Switch to agent mode if you want me to update the dashboard file directly with all these changes!**

