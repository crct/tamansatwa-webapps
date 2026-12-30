/**
* --------------------------------------------------------------------------
* noUoSlider Range Price
* --------------------------------------------------------------------------
*/

var stepsSlider = document.getElementById('steps-slider');
var input0 = document.getElementById('input-with-keypress-0');
var input1 = document.getElementById('input-with-keypress-1');
var inputs = [input0, input1];

noUiSlider.create(stepsSlider, {
    start: [30000, 50000],
    connect: true,
    tooltips: [true, wNumb({ decimals: 2 })],
    range: {
        'min': [1000],
        'max': 1000000
    }
});

stepsSlider.noUiSlider.on('update', function (values, handle) {
    inputs[handle].value = values[handle];
});