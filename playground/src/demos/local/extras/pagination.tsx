import { useId, useState, type MouseEvent } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Example, ExampleWrapper } from "@/demos/example"

const rowCount = 23
const rows = Array.from({ length: rowCount }, (_, index) => index + 1)

export default function PaginatedResultsExample() {
  const id = `${useId()}-demo-pagination-size`
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const pageCount = Math.ceil(rowCount / pageSize)
  const firstRow = (page - 1) * pageSize
  const visibleRows = rows.slice(firstRow, firstRow + pageSize)

  function changePage(event: MouseEvent<HTMLAnchorElement>, nextPage: number) {
    event.preventDefault()
    setPage(Math.max(1, Math.min(nextPage, pageCount)))
  }

  return (
    <ExampleWrapper>
      <Example title="Results with icon-only navigation" className="p-6 sm:p-8">
        <Field orientation="horizontal">
          <FieldLabel htmlFor={id}>Rows per page</FieldLabel>
          <NativeSelect
            id={id}
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.currentTarget.value))
              setPage(1)
            }}
          >
            {[5, 10, 20].map((size) => (
              <NativeSelectOption key={size} value={size}>{size}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-2">
          <p role="status" className="text-sm text-muted-foreground">
            Rows {firstRow + 1}–{firstRow + visibleRows.length} of {rowCount}
          </p>
          <ul className="divide-y rounded-lg border" aria-label="Results">
            {visibleRows.map((row) => (
              <li key={row} className="px-3 py-1.5 text-sm">Record {row}</li>
            ))}
          </ul>
        </div>
        <Pagination aria-label="Results pages">
          <PaginationContent className="flex-wrap justify-center">
            <PaginationItem>
              <PaginationPrevious
                href={page > 1 ? "#" : undefined}
                aria-disabled={page === 1}
                tabIndex={page === 1 ? -1 : undefined}
                onClick={(event) => changePage(event, page - 1)}
                size="icon"
                text=""
                className="p-0! aria-disabled:opacity-50"
              />
            </PaginationItem>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
              <PaginationItem key={pageNumber}>
                <PaginationLink
                  href="#"
                  aria-label={`Page ${pageNumber}`}
                  isActive={pageNumber === page}
                  onClick={(event) => changePage(event, pageNumber)}
                >
                  {pageNumber}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href={page < pageCount ? "#" : undefined}
                aria-disabled={page === pageCount}
                tabIndex={page === pageCount ? -1 : undefined}
                onClick={(event) => changePage(event, page + 1)}
                size="icon"
                text=""
                className="p-0! aria-disabled:opacity-50"
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </Example>
    </ExampleWrapper>
  )
}
