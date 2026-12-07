import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const DEFAULT_CELL_WIDTHS = ["h-4 w-32", "h-4 w-24", "h-4 w-16", "h-4 w-20", "h-4 w-24"];

export function TableRowsSkeleton({
  columns,
  rows = 5,
  widths,
}: {
  columns: number;
  rows?: number;
  widths?: string[];
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <TableRow key={rowIndex}>
          {Array.from({ length: columns }, (_, columnIndex) => (
            <TableCell key={columnIndex}>
              <Skeleton
                className={
                  widths?.[columnIndex] ??
                  DEFAULT_CELL_WIDTHS[columnIndex % DEFAULT_CELL_WIDTHS.length]
                }
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function TableSkeleton({
  columns = 5,
  rows = 5,
  className,
}: {
  columns?: number;
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <Table>
        <TableHeader>
          <TableRow>
            {Array.from({ length: columns }, (_, index) => (
              <TableHead key={index}>
                <Skeleton className="h-4 w-16" />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRowsSkeleton columns={columns} rows={rows} />
        </TableBody>
      </Table>
    </div>
  );
}
