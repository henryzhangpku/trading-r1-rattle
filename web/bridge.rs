// Compile the executable finance subset of the Rattle port to WebAssembly.
// One caller, one fixed buffer, no allocator or string ownership across the ABI.
#[path = "../src/finance.rt"]
mod finance;
#[path = "../src/series.rt"]
mod series;

const SIZE: usize = 131072;
static mut BUFFER: [u8; SIZE] = [0; SIZE];

#[unsafe(no_mangle)]
pub extern "C" fn buffer() -> *mut u8 {
    core::ptr::addr_of_mut!(BUFFER).cast::<u8>()
}

#[unsafe(no_mangle)]
pub extern "C" fn calculate(len: usize) -> usize {
    if len > SIZE { return 0; }
    let bytes = unsafe { core::slice::from_raw_parts(buffer(), len) };
    let Ok(input) = std::str::from_utf8(bytes) else { return 0 };
    let Some(answer) = finance::calculate(input) else { return 0 };
    if answer.len() > SIZE { return 0; }
    unsafe { core::ptr::copy_nonoverlapping(answer.as_ptr(), buffer(), answer.len()); }
    answer.len()
}
