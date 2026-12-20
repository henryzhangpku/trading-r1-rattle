.PHONY: all test native clean
all: .build/engine

# Compile the executable subset of the same .rt files on non-Linux hosts.
.build/engine: $(wildcard src/*.rt) Makefile
	mkdir -p .build/compat
	for f in src/*.rt; do sed -E '/^#!\[(dialect|targets)/d; /^#\[total\]/d; /^ +ensures /d' "$$f" > ".build/compat/$$(basename "$$f" .rt).rs"; done
	rustc --edition 2024 -C overflow-checks=yes .build/compat/main.rs -o $@

native:
	bazel build //:engine

test: all
	bash tests/run.sh

clean:
	rm -rf .build
